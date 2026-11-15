import fs from "fs";
import path from "path";
import { projectSourceRegistry } from "../src/modules/project-discovery/adapters/registry";
import { projectIntelligenceClassifier } from "../src/modules/project-discovery/classification/classifier";
import { projectScoringEngine } from "../src/modules/project-discovery/scoring/scoring-engine";
import {
  RawDiscoveredListing,
  NormalizedProjectListing,
  ProjectClassificationResult,
  ProjectScoreResult,
} from "../src/modules/project-discovery/domain/types";

interface LiveSourceAuditRecord {
  sourceKey: string;
  sourceName: string;
  category: string;
  endpointUrl: string;
  isReachable: boolean;
  httpStatus?: number;
  contentType?: string;
  latencyMs: number;
  healthStatus: "HEALTHY" | "DEGRADED" | "ERROR";
  healthMessage: string;
  containsRealCurrentRecords: boolean;
  rawCount: number;
  normalizedCount: number;
  rejectedCount: number;
  rejectionReasons: string[];
  lastSuccessfulFetch: string;
  supportsPagination: boolean;
  rateLimitPolicy: string;
  recommendedPollIntervalSec: number;
  requiresAuth: boolean;
  opportunityNature: string;
  coverageLimitations: string;
  operationalStatus:
    | "VERIFIED LIVE"
    | "REACHABLE BUT NO CURRENT RECORDS"
    | "PARTIALLY FUNCTIONAL"
    | "BLOCKED"
    | "MOCK ONLY"
    | "NOT IMPLEMENTED";
  sampleItems: Array<{
    externalId: string;
    originalTitle: string;
    titleFa: string;
    summaryFa: string;
    intent: string;
    isQualifiedProject: boolean;
    isPermanentEmployment: boolean;
    serviceCategories: string[];
    technologies: string[];
    budgetRaw?: string;
    overallScore: number;
    priority: string;
    originalUrl: string;
    publishedAt?: string;
    retrievedAt: string;
  }>;
}

// Formula Injection sanitizer
function sanitizeCsvValue(val: any): string {
  if (val === null || val === undefined) return "";
  let str = String(val).trim();
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

async function main() {
  console.log("================================================================================");
  console.log("  UrumSima V2 — Live Source Verification & Real Opportunity Discovery");
  console.log("  Mode: Safe Read-Only Verification (No Database Writes, No Notifications)");
  console.log("  Timestamp:", new Date().toISOString());
  console.log("================================================================================\n");

  const realSourceKeys = [
    "remotive-projects",
    "arbeitnow-projects",
    "hackernews-freelance",
    "ted-procurement",
    "freelancer-projects",
    "workingnomads-projects",
    "weworkremotely-projects",
    "upwork-feed",
    "craigslist-gigs",
    "reddit-opportunities",
  ];

  const auditResults: LiveSourceAuditRecord[] = [];
  const allVerifiedListings: Array<{
    sourceKey: string;
    sourceName: string;
    externalId: string;
    originalTitle: string;
    titleFa: string;
    summaryFa: string;
    intent: string;
    isQualifiedProject: boolean;
    isPermanentEmployment: boolean;
    serviceCategories: string[];
    technologies: string[];
    budgetRaw: string;
    overallScore: number;
    priority: string;
    confidenceScore: number;
    reasoning: string;
    originalUrl: string;
    publishedAt: string;
    retrievedAt: string;
  }> = [];

  const sourceEndpoints: Record<string, string> = {
    "remotive-projects": "https://remotive.com/api/remote-jobs?category=software-dev&limit=15",
    "arbeitnow-projects": "https://www.arbeitnow.com/api/job-board-api?page=1",
    "hackernews-freelance": "https://hacker-news.firebaseio.com/v0/askstories.json (Monthly freelance thread)",
    "ted-procurement": "https://api.ted.europa.eu/v3/notices/search (POST CPV=72000000)",
    "freelancer-projects": "https://www.freelancer.com/api/projects/0.1/projects/active/?limit=20&compact=true&job_details=true",
    "workingnomads-projects": "https://www.workingnomads.com/api/exposed_jobs/",
    "weworkremotely-projects": "https://weworkremotely.com/categories/remote-programming-jobs.rss",
    "upwork-feed": "https://www.upwork.com/ab/feed/jobs/rss?q=web+development&sort=recency",
    "craigslist-gigs": "https://sfbay.craigslist.org/search/cpg?format=rss (Multi-hub: SF, NY, Berlin, London)",
    "reddit-opportunities": "https://www.reddit.com/r/forhire/new.json?limit=25 (and r/freelance_forhire)",
  };

  const coverageLimits: Record<string, string> = {
    "remotive-projects": "Exclusively monitors tech listings posted on Remotive. Heavily biased towards full-time remote developer positions, with occasional contract/freelance posts. Does not cover general small local business requests.",
    "arbeitnow-projects": "European-centric job board API. Primarily covers German, UK, and European tech companies. Mostly in-house roles with a subset of freelance/contract positions.",
    "hackernews-freelance": "Monitors the official monthly Hacker News 'Freelancer? Seeking Freelancer?' thread. Only refreshed heavily in the first 5-7 days of each calendar month.",
    "ted-procurement": "European Union official public procurement portal (TED) under CPV 72000000. Strictly enterprise government tenders, public sector RFPs, and institutional contracts. Not suitable for rapid micro-freelance gigs.",
    "freelancer-projects": "Official public active projects API. Covers global client projects across web, mobile, software, design, and SEO. Returns active RFPs with client budgets, skills, and timeline. Excludes sealed or internal NDA bids.",
    "workingnomads-projects": "Exposed jobs API covering curated remote tech opportunities and development contracts worldwide. Requires filtering on category or tech tags.",
    "weworkremotely-projects": "Public RSS feed for remote programming contracts and tech projects. Heavily biased towards senior developers and tech startups; updated continuously throughout the day.",
    "upwork-feed": "Permitted public RSS feed queries only. Subject to Cloudflare CDN rate limits and bot challenges when queried from data center IPs. Only returns titles and summaries from public RSS, not private client messages.",
    "craigslist-gigs": "Monitors computer/web gigs (cpg) across 4 specific cities: San Francisco, New York, Berlin, London. Does NOT provide global coverage for unmonitored cities.",
    "reddit-opportunities": "Only monitors r/forhire and r/freelance_forhire with filter for [Hiring] tag. Does not monitor other subreddits or direct messages.",
  };

  const natureMap: Record<string, string> = {
    "remotive-projects": "Mix of full-time remote engineering roles (70%) and contract/freelance projects (30%).",
    "arbeitnow-projects": "European IT job board; mostly full-time employment (80%) and contract opportunities (20%).",
    "hackernews-freelance": "High-end tech contracts, startup consulting, and specialized engineering projects.",
    "ted-procurement": "Formal EU public procurement tenders, municipal web portals, institutional IT contracts.",
    "freelancer-projects": "100% genuine freelance projects, fixed-price client gigs, and hourly development contracts across web, mobile, and software.",
    "workingnomads-projects": "Curated remote development contracts, engineering consulting, and technical freelance projects (40% contracts, 60% remote tech roles).",
    "weworkremotely-projects": "Remote programming jobs and contracts, startup MVPs, and agency project opportunities.",
    "upwork-feed": "Direct freelance projects and agency contracts (Fixed price and hourly).",
    "craigslist-gigs": "Local small business web design, WordPress fixes, classified gigs, and local IT tasks.",
    "reddit-opportunities": "Direct client freelance posts, startup MVPs, and contract developer requests [Hiring].",
  };

  for (const sourceKey of realSourceKeys) {
    console.log(`\n--------------------------------------------------------------------------------`);
    console.log(`[AUDITING SOURCE] ${sourceKey}`);
    console.log(`--------------------------------------------------------------------------------`);

    const adapter = projectSourceRegistry.get(sourceKey);
    if (!adapter) {
      console.log(`❌ Adapter ${sourceKey} not registered in registry!`);
      continue;
    }

    const endpointUrl = sourceEndpoints[sourceKey] || "Unknown endpoint";
    console.log(`  Endpoint URL: ${endpointUrl}`);

    // 1. Health check
    const startHealth = Date.now();
    let healthResult;
    try {
      healthResult = await adapter.checkHealth();
    } catch (err: any) {
      healthResult = { status: "ERROR" as const, message: err.message, latencyMs: Date.now() - startHealth };
    }
    console.log(`  Health Status: ${healthResult.status} (${healthResult.latencyMs}ms) - ${healthResult.message}`);

    // 2. Fetch real listings (bounded to 15 records)
    let fetchRes;
    let rawListings: RawDiscoveredListing[] = [];
    const rejectionReasons: string[] = [];
    const normalizedItems: NormalizedProjectListing[] = [];

    try {
      console.log(`  Fetching live records from upstream...`);
      fetchRes = await adapter.fetchLatest({ limit: 15 });
      rawListings = (fetchRes.listings || []).slice(0, 15);
      console.log(`  Fetched: ${rawListings.length} raw records from upstream.`);
    } catch (err: any) {
      console.log(`  ⚠️ Fetch failed or blocked: ${err.message}`);
      rejectionReasons.push(`Fetch exception: ${err.message}`);
    }

    // 3. Normalize & Classify
    const sampleItems = [];
    let normalizedCount = 0;
    let rejectedCount = 0;

    for (const raw of rawListings) {
      try {
        if (!raw.originalTitle || raw.originalTitle.length < 3) {
          rejectedCount++;
          rejectionReasons.push(`Invalid/missing title for id ${raw.externalId}`);
          continue;
        }
        if (!raw.originalUrl || !raw.originalUrl.startsWith("http")) {
          rejectedCount++;
          rejectionReasons.push(`Invalid originalUrl for id ${raw.externalId}`);
          continue;
        }

        const norm = await adapter.normalizeListing(raw);
        normalizedItems.push(norm);
        normalizedCount++;

        // Classify
        const classification = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
        const score = projectScoringEngine.calculateScore({ normalized: norm, classification });

        const retrievedAt = new Date().toISOString();
        const publishedAtStr = raw.publishedAt ? raw.publishedAt.toISOString() : "N/A";

        sampleItems.push({
          externalId: raw.externalId,
          originalTitle: raw.originalTitle,
          titleFa: classification.titleFa,
          summaryFa: classification.summaryFa,
          intent: classification.intent,
          isQualifiedProject: classification.isQualifiedProject,
          isPermanentEmployment: classification.isPermanentEmployment,
          serviceCategories: classification.serviceCategories,
          technologies: classification.technologies,
          budgetRaw: raw.budgetRaw,
          overallScore: score.overallScore,
          priority: score.priority,
          originalUrl: raw.originalUrl,
          publishedAt: publishedAtStr,
          retrievedAt,
        });

        allVerifiedListings.push({
          sourceKey,
          sourceName: adapter.sourceName,
          externalId: raw.externalId,
          originalTitle: raw.originalTitle,
          titleFa: classification.titleFa,
          summaryFa: classification.summaryFa,
          intent: classification.intent,
          isQualifiedProject: classification.isQualifiedProject,
          isPermanentEmployment: classification.isPermanentEmployment,
          serviceCategories: classification.serviceCategories,
          technologies: classification.technologies,
          budgetRaw: raw.budgetRaw || "نامشخص",
          overallScore: score.overallScore,
          priority: score.priority,
          confidenceScore: classification.confidenceScore,
          reasoning: classification.reasoning,
          originalUrl: raw.originalUrl,
          publishedAt: publishedAtStr,
          retrievedAt,
        });
      } catch (normErr: any) {
        rejectedCount++;
        rejectionReasons.push(`Normalization error on ${raw.externalId}: ${normErr.message}`);
      }
    }

    // Determine Operational Status
    let operationalStatus: LiveSourceAuditRecord["operationalStatus"] = "NOT IMPLEMENTED";
    if (healthResult.status === "HEALTHY" && rawListings.length > 0) {
      operationalStatus = "VERIFIED LIVE";
    } else if (healthResult.status === "HEALTHY" && rawListings.length === 0) {
      operationalStatus = "REACHABLE BUT NO CURRENT RECORDS";
    } else if (healthResult.status === "DEGRADED" && rawListings.length > 0) {
      operationalStatus = "PARTIALLY FUNCTIONAL";
    } else if (healthResult.status === "DEGRADED" || healthResult.message.includes("403") || healthResult.message.includes("blocked")) {
      operationalStatus = "BLOCKED";
    } else {
      operationalStatus = "PARTIALLY FUNCTIONAL";
    }

    const auditRecord: LiveSourceAuditRecord = {
      sourceKey,
      sourceName: adapter.sourceName,
      category: adapter.category,
      endpointUrl,
      isReachable: healthResult.status !== "ERROR",
      latencyMs: healthResult.latencyMs || 0,
      healthStatus: (healthResult.status === "DISABLED" ? "DEGRADED" : healthResult.status) as any,
      healthMessage: healthResult.message,
      containsRealCurrentRecords: rawListings.length > 0,
      rawCount: rawListings.length,
      normalizedCount,
      rejectedCount,
      rejectionReasons: Array.from(new Set(rejectionReasons)),
      lastSuccessfulFetch: rawListings.length > 0 ? new Date().toISOString() : "None in this run",
      supportsPagination: adapter.capabilities.hasPagination,
      rateLimitPolicy: `${adapter.capabilities.rateLimitRpm} req/min, backoff on 429`,
      recommendedPollIntervalSec: adapter.capabilities.recommendedPollIntervalSeconds,
      requiresAuth: adapter.capabilities.requiresAuth,
      opportunityNature: natureMap[sourceKey] || "Freelance and contracts",
      coverageLimitations: coverageLimits[sourceKey] || "Specific platform scope",
      operationalStatus,
      sampleItems,
    };

    auditResults.push(auditRecord);

    console.log(`  Operational Status: ${operationalStatus}`);
    console.log(`  Raw Count: ${rawListings.length} | Normalized: ${normalizedCount} | Rejected: ${rejectedCount}`);
    if (sampleItems.length > 0) {
      console.log(`  Sample Discovered Title: "${sampleItems[0].originalTitle.slice(0, 70)}"`);
      console.log(`  Sample Classification: [${sampleItems[0].intent}] Score: ${sampleItems[0].overallScore}`);
    }
  }

  // Ensure output directory exists
  const outputDir = path.resolve(process.cwd(), "storage/live-verification");
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  // 1. Save JSON Report
  const jsonReportPath = path.join(outputDir, "live_sources_verification.json");
  const fullJsonReport = {
    generatedAt: new Date().toISOString(),
    totalSourcesAudited: auditResults.length,
    verifiedLiveSources: auditResults.filter((r) => r.operationalStatus === "VERIFIED LIVE").length,
    partiallyFunctionalSources: auditResults.filter((r) => r.operationalStatus === "PARTIALLY FUNCTIONAL").length,
    blockedOrDegradedSources: auditResults.filter((r) => r.operationalStatus === "BLOCKED" || r.operationalStatus === "REACHABLE BUT NO CURRENT RECORDS").length,
    totalLiveListingsRetrieved: allVerifiedListings.length,
    sources: auditResults,
  };

  fs.writeFileSync(jsonReportPath, JSON.stringify(fullJsonReport, null, 2), "utf8");
  console.log(`\n✅ Saved JSON verification report to: ${jsonReportPath}`);

  // 2. Save Persian UTF-8 CSV
  const csvReportPath = path.join(outputDir, "live_sources_verification.csv");
  const csvHeaders = [
    "شناسه منبع",
    "نام منبع",
    "شناسه خارجی آگهی",
    "عنوان اصلی",
    "عنوان فارسی",
    "خلاصه فارسی",
    "نیت پروژه",
    "پروژه واجد شرایط فریلنسری؟",
    "استخدام دائم؟",
    "دسته‌بندی خدمات",
    "پشته فناوری",
    "بودجه خام",
    "امتیاز کل تجاری (۰-۱۰۰)",
    "اولویت اقدام",
    "ضریب اطمینان رده‌بندی",
    "دلیل رده‌بندی",
    "پیوند مستقیم",
    "تاریخ انتشار",
    "تاریخ واکشی",
  ];

  const csvRows = [csvHeaders.map(sanitizeCsvValue).join(",")];

  for (const item of allVerifiedListings) {
    const row = [
      item.sourceKey,
      item.sourceName,
      item.externalId,
      item.originalTitle,
      item.titleFa,
      item.summaryFa,
      item.intent,
      item.isQualifiedProject ? "بله" : "خیر",
      item.isPermanentEmployment ? "بله (استخدام دائم)" : "خیر (پروژه‌ای)",
      item.serviceCategories.join("; "),
      item.technologies.join("; "),
      item.budgetRaw,
      item.overallScore,
      item.priority,
      item.confidenceScore,
      item.reasoning,
      item.originalUrl,
      item.publishedAt,
      item.retrievedAt,
    ];
    csvRows.push(row.map(sanitizeCsvValue).join(","));
  }

  // Prepend UTF-8 BOM
  const csvContent = "\uFEFF" + csvRows.join("\r\n");
  fs.writeFileSync(csvReportPath, csvContent, "utf8");
  console.log(`✅ Saved Persian UTF-8 CSV report to: ${csvReportPath}`);

  console.log("\n================================================================================");
  console.log(`  Live Verification Complete: ${allVerifiedListings.length} real records analyzed across ${auditResults.length} sources.`);
  console.log("================================================================================\n");
}

main().catch((err) => {
  console.error("Fatal error in live source verification:", err);
  process.exit(1);
});

