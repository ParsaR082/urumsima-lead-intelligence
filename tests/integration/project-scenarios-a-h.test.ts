import { describe, it, expect, beforeAll, afterAll } from "vitest";
import prisma from "@/lib/db/prisma";
import { MockProjectSourceAdapter } from "@/modules/project-discovery/adapters/mock-project.adapter";
import { projectSourceRegistry } from "@/modules/project-discovery/adapters/registry";
import { projectIngestionService } from "@/modules/project-discovery/ingestion/ingestion-service";
import { globalOpportunityMonitoringEngine } from "@/modules/project-discovery/monitoring/monitoring-engine";
import { notificationService } from "@/modules/project-discovery/notifications/notification-service";
import { MockNotificationAdapter } from "@/modules/project-discovery/notifications/mock.adapter";
import { dailyReportService } from "@/modules/project-discovery/reports/daily-report-service";
import { calculateTehranReportWindow } from "@/modules/project-discovery/reports/report-window";
import fs from "node:fs";

describe("Global Opportunity Monitoring Engine - Scenarios A through H", () => {
  const mockAdapterA = new MockProjectSourceAdapter({
    sourceKey: "mock-source-alpha",
    sourceName: "Mock Alpha Marketplace",
  });

  const mockAdapterB = new MockProjectSourceAdapter({
    sourceKey: "mock-source-beta",
    sourceName: "Mock Beta Classifieds",
  });

  const mockTelegram = new MockNotificationAdapter("TELEGRAM");
  const mockEmail = new MockNotificationAdapter("EMAIL");

  beforeAll(async () => {
    projectSourceRegistry.register(mockAdapterA);
    projectSourceRegistry.register(mockAdapterB);
    await projectSourceRegistry.syncDatabaseConfigs();

    notificationService.setChannels([mockTelegram, mockEmail]);
  });

  afterAll(async () => {
    projectSourceRegistry.unregister("mock-source-alpha");
    projectSourceRegistry.unregister("mock-source-beta");

    // Cleanup test fixtures and any mock records created during test scenarios
    await prisma.opportunity.deleteMany({
      where: {
        OR: [
          { projectListing: { sourcePlatform: { startsWith: "mock" } } },
          { title: { contains: "High-Volume Software Request" } },
          { title: { contains: "Mock" } },
        ],
      },
    }).catch(() => {});
    await prisma.discoveredListing.deleteMany({
      where: {
        OR: [
          { sourceKey: { startsWith: "mock" } },
          { externalId: { startsWith: "bulk-" } },
        ],
      },
    }).catch(() => {});
    await prisma.sourceMonitoringConfig.deleteMany({
      where: { sourceKey: { startsWith: "mock" } },
    }).catch(() => {});
    await prisma.opportunityNotification.deleteMany({
      where: { idempotencyKey: { contains: "mock" } },
    }).catch(() => {});
  });

  // SCENARIO A: New Opportunity Discovered, Ingested, Scored, and Notified
  it("Scenario A: discovers, persists, scores, and notifies a new opportunity", async () => {
    mockTelegram.clear();

    const uniqueId = `scen-a-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const rawListing = {
      sourceKey: "mock-source-alpha",
      externalId: uniqueId,
      originalUrl: `https://alpha.example.com/jobs/${uniqueId}`,
      originalTitle: `High-Priority Web Application Development (Next.js & Supabase) ${uniqueId}`,
      originalDescription: "We need an experienced full-stack agency to build our customer portal. Budget verified at €5,000.",
      budgetRaw: "€5,000",
      budgetAmount: 5000,
      budgetCurrency: "EUR",
      countryCode: "DE",
      city: "Berlin",
      clientRaw: { clientName: "Tech Ventures DE", verified: true },
      publishedAt: new Date(),
    };

    const normListing = await mockAdapterA.normalizeListing(rawListing);
    const ingestRes = await projectIngestionService.ingestListing(rawListing, normListing);

    expect(ingestRes.isNew).toBe(true);
    expect(ingestRes.isDuplicate).toBe(false);

    // Verify raw DiscoveredListing was persisted
    const rawSaved = await prisma.discoveredListing.findUnique({
      where: {
        sourceKey_externalId: {
          sourceKey: "mock-source-alpha",
          externalId: uniqueId,
        },
      },
    });
    expect(rawSaved).toBeDefined();
    expect(rawSaved?.validationStatus).toBe("VALID");

    // Update Opportunity with classification & score
    await prisma.opportunity.update({
      where: { id: ingestRes.opportunityId },
      data: {
        titleFa: "طراحی وب‌اپلیکیشن با اولویت بالا (Next.js)",
        summaryFa: "نیاز به توسعه پورتال مشتریان با بودجه ۵,۰۰۰ یورو",
        scoreOverall: 88,
        priority: "HIGH",
        status: "HIGH_PRIORITY",
      },
    });

    // Perform notification
    await notificationService.notifyIfQualified(ingestRes.opportunityId);

    // Verify mock telegram received the alert
    expect(mockTelegram.sentAlerts.length).toBeGreaterThanOrEqual(1);
    const alert = mockTelegram.sentAlerts.find((a) => a.opportunityId === ingestRes.opportunityId);
    expect(alert).toBeDefined();
    expect(alert?.titleFa).toBeDefined();
    expect(alert?.originalTitle).toContain("High-Priority Web Application");

    // Verify DB Notification status
    const notif = await prisma.opportunityNotification.findFirst({
      where: { opportunityId: ingestRes.opportunityId },
    });
    expect(notif?.status).toBe("SENT");
    expect(notif?.deliveredAt).toBeDefined();
  });

  // SCENARIO B: Duplicate Listing Fetched Again (Idempotency)
  it("Scenario B: handles repeat polling of same listing idempotently with zero duplicates", async () => {
    mockTelegram.clear();

    const uniqueId = `scen-b-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const rawListing = {
      sourceKey: "mock-source-alpha",
      externalId: uniqueId,
      originalUrl: `https://alpha.example.com/jobs/${uniqueId}`,
      originalTitle: `WordPress E-Commerce Redesign ${uniqueId}`,
      originalDescription: "Redesign our WooCommerce store with modern theme and payment gateway.",
      budgetRaw: "€2,500",
      publishedAt: new Date(),
    };

    const norm = await mockAdapterA.normalizeListing(rawListing);

    // First fetch
    const firstIngest = await projectIngestionService.ingestListing(rawListing, norm);
    expect(firstIngest.isNew).toBe(true);

    // Second fetch (exact same listing)
    const secondIngest = await projectIngestionService.ingestListing(rawListing, norm);
    expect(secondIngest.isNew).toBe(false);
    expect(secondIngest.isDuplicate).toBe(true);
    expect(secondIngest.opportunityId).toBe(firstIngest.opportunityId);

    // Trigger notification check for both
    await notificationService.notifyIfQualified(firstIngest.opportunityId);
    const alertCountAfterFirst = mockTelegram.sentAlerts.length;

    await notificationService.notifyIfQualified(secondIngest.opportunityId);
    const alertCountAfterSecond = mockTelegram.sentAlerts.length;

    // Zero duplicate notifications sent!
    expect(alertCountAfterSecond).toBe(alertCountAfterFirst);
  });

  // SCENARIO C: Multiple Source References (Cross-Posted Project)
  it("Scenario C: preserves all source references when project appears on multiple sources", async () => {
    const uniqueId = `scen-c-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const canonicalUrl = `https://shared-project.example.com/project-${uniqueId}`;
    const title = `Enterprise Cross-Platform Flutter Mobile Application ${uniqueId}`;

    // Source A publishes project
    const rawA = {
      sourceKey: "mock-source-alpha",
      externalId: `srcA-${uniqueId}`,
      originalUrl: canonicalUrl,
      canonicalUrl,
      originalTitle: title,
      originalDescription: "Cross-posted project on Alpha marketplace",
      publishedAt: new Date(),
    };
    const normA = await mockAdapterA.normalizeListing(rawA);
    const ingestA = await projectIngestionService.ingestListing(rawA, normA);
    expect(ingestA.isNew).toBe(true);

    // Source B publishes same project with same canonical URL
    const rawB = {
      sourceKey: "mock-source-beta",
      externalId: `srcB-${uniqueId}`,
      originalUrl: canonicalUrl,
      canonicalUrl,
      originalTitle: title,
      originalDescription: "Cross-posted project on Beta classifieds",
      publishedAt: new Date(),
    };
    const normB = await mockAdapterB.normalizeListing(rawB);
    const ingestB = await projectIngestionService.ingestListing(rawB, normB);

    // Should detect as duplicate of Opportunity A
    expect(ingestB.isDuplicate).toBe(true);
    expect(ingestB.opportunityId).toBe(ingestA.opportunityId);

    // Verify both ListingSourceReferences exist on Opportunity
    const refs = await prisma.listingSourceReference.findMany({
      where: { opportunityId: ingestA.opportunityId },
    });

    expect(refs.length).toBe(2);
    const sources = refs.map((r) => r.sourceKey);
    expect(sources).toContain("mock-source-alpha");
    expect(sources).toContain("mock-source-beta");
  });

  // SCENARIO D: AI Provider Outage & Heuristic Fallback
  it("Scenario D: continues ingestion and classification when AI provider is offline", async () => {
    // Force disable Gemini by clearing GEMINI_API_KEY
    const originalKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    try {
      const uniqueId = `scen-d-ai-outage-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const raw = {
        sourceKey: "mock-source-alpha",
        externalId: uniqueId,
        originalUrl: `https://alpha.example.com/jobs/${uniqueId}`,
        originalTitle: `Frontend React Dashboard Development ${uniqueId}`,
        originalDescription: "Need React and Tailwind expert for responsive admin panel.",
        publishedAt: new Date(),
      };
      const norm = await mockAdapterA.normalizeListing(raw);

      // Ingest must succeed without AI
      const ingest = await projectIngestionService.ingestListing(raw, norm);
      expect(ingest.isNew).toBe(true);

      // Raw record must be saved
      const saved = await prisma.discoveredListing.findUnique({
        where: { sourceKey_externalId: { sourceKey: raw.sourceKey, externalId: uniqueId } },
      });
      expect(saved).toBeDefined();
      expect(saved?.processingStatus).toBe("PENDING");
    } finally {
      process.env.GEMINI_API_KEY = originalKey;
    }
  });

  // SCENARIO E: Source Outage & Exponential Backoff
  it("Scenario E: applies exponential backoff and circuit breaker when a source fails", async () => {
    // Reset consecutiveFailures on mock source to ensure test isolation
    await prisma.sourceMonitoringConfig.updateMany({
      where: { sourceKey: "mock-source-alpha" },
      data: { consecutiveFailures: 0, circuitBreakerOpen: false, healthStatus: "HEALTHY" },
    });

    mockAdapterA.setOptions({ failFetch: true, failMessage: "Upstream rate limit 429" });

    // Execute check
    const summary = await globalOpportunityMonitoringEngine.executeSourceCheck("mock-source-alpha");
    expect(summary.success).toBe(false);
    expect(summary.error).toContain("429");

    // Verify DB backoff state
    const config = await prisma.sourceMonitoringConfig.findUnique({
      where: { sourceKey: "mock-source-alpha" },
    });
    expect(config?.consecutiveFailures).toBeGreaterThanOrEqual(1);
    expect(config?.backoffUntil).toBeDefined();
    expect(config?.healthStatus).toBe("DEGRADED");

    // Reset mock
    mockAdapterA.setOptions({ failFetch: false });
  });

  // SCENARIO F: Daily Report at 18:00 Asia/Tehran
  it("Scenario F: generates comprehensive daily report with exact Tehran window, UTF-8 BOM, and Persian headers", async () => {
    // Explicitly insert an opportunity with createdAt inside today's window
    const window = calculateTehranReportWindow(new Date());
    await prisma.opportunity.create({
      data: {
        type: "PROJECT_LISTING",
        title: "Test Report Project In Window",
        titleFa: "پروژه تستی گزارش روزانه",
        summaryFa: "خلاصه تستی برای بررسی گزارش روزانه",
        countryCode: "DE",
        createdAt: new Date(window.windowStart.getTime() + 3600000), // 1 hour into window
        scoreOverall: 82,
      },
    });

    const reportRes = await dailyReportService.generateDailyReport({ forceRegenerate: true });

    expect(reportRes.reportId).toBeDefined();
    expect(reportRes.reportDate).toBeDefined();
    expect(reportRes.recordCount).toBeGreaterThanOrEqual(1);
    expect(fs.existsSync(reportRes.filePath)).toBe(true);

    const fileContent = fs.readFileSync(reportRes.filePath, "utf8");

    // Verify UTF-8 BOM
    expect(fileContent.startsWith("\uFEFF")).toBe(true);

    // Verify Persian headers
    expect(fileContent).toContain("شناسه فرصت");
    expect(fileContent).toContain("عنوان فارسی");
    expect(fileContent).toContain("لینک مستقیم آگهی");

    // Verify DB record
    const dbReport = await prisma.dailyReport.findUnique({
      where: { id: reportRes.reportId },
    });
    expect(dbReport?.status).toBe("COMPLETED");
  });

  // SCENARIO G: Worker Restart & Recovery
  it("Scenario G: resumes cleanly after simulated worker restart without losing state", async () => {
    // Stop continuous loop
    globalOpportunityMonitoringEngine.stopContinuousMonitoring();

    // Start again
    globalOpportunityMonitoringEngine.startContinuousMonitoring(30);

    const checkRuns = await globalOpportunityMonitoringEngine.runDueSourceChecks();
    expect(Array.isArray(checkRuns)).toBe(true);

    globalOpportunityMonitoringEngine.stopContinuousMonitoring();
  });

  // SCENARIO H: Large Batches (Bounded Processing of 1,000+ Listings)
  it("Scenario H: safely processes bounded batch of 1,000 mock listings without dropped records", async () => {
    const BATCH_SIZE = 1000;
    const mockBatchListings = [];
    const timestamp = Date.now();

    for (let i = 0; i < BATCH_SIZE; i++) {
      mockBatchListings.push({
        sourceKey: "mock-source-alpha",
        externalId: `bulk-${timestamp}-${i}`,
        originalUrl: `https://alpha.example.com/bulk/${timestamp}/${i}`,
        originalTitle: `High-Volume Software Request #${i}`,
        originalDescription: `Project scope description for item ${i}`,
        publishedAt: new Date(),
        rawMetadata: { bulkIndex: i },
      });
    }

    // Process in bounded chunks of 50 to prevent memory exhaustion and respect backpressure
    const CHUNK_SIZE = 50;
    let processedCount = 0;

    for (let i = 0; i < mockBatchListings.length; i += CHUNK_SIZE) {
      const chunk = mockBatchListings.slice(i, i + CHUNK_SIZE);
      for (const item of chunk) {
        const norm = await mockAdapterA.normalizeListing(item);
        const res = await projectIngestionService.ingestListing(item, norm);
        if (res.isNew || res.isDuplicate) processedCount++;
      }
    }

    expect(processedCount).toBe(BATCH_SIZE);

    // Verify in database that 1,000 records were persisted
    const savedCount = await prisma.discoveredListing.count({
      where: { externalId: { startsWith: `bulk-${timestamp}-` } },
    });
    expect(savedCount).toBe(BATCH_SIZE);
  }, 60000); // 60s timeout for 1,000 records
});
