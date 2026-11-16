import fs from "node:fs";
import path from "node:path";
import prisma from "@/lib/db/prisma";
import { projectSourceRegistry } from "@/modules/project-discovery/adapters/registry";
import { projectIngestionService } from "@/modules/project-discovery/ingestion/ingestion-service";
import { projectIntelligenceClassifier } from "@/modules/project-discovery/classification/classifier";
import { projectScoringEngine } from "@/modules/project-discovery/scoring/scoring-engine";
import { dailyReportService } from "@/modules/project-discovery/reports/daily-report-service";
import logger from "@/lib/logger";

interface LiveTestRow {
  rowNumber: number;
  sourceKey: string;
  sourceName: string;
  externalId: string;
  originalTitle: string;
  titleFa: string;
  summaryFa: string;
  originalUrl: string;
  budgetRaw: string;
  ingestionStatus: "NEW" | "DUPLICATE" | "INVALID";
  intent: string;
  relevance: string;
  clientIntent: string;
  commercialActionability: string;
  isQualifiedProject: boolean;
  scoreOverall: number;
  priority: string;
  technologies: string;
  serviceCategories: string;
  ruleReasoning: string;
  retrievedAt: string;
}

function sanitizeCsv(val: any): string {
  if (val === null || val === undefined) return "";
  let str = String(val).trim();
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

async function main() {
  console.log("================================================================================");
  console.log("  URUMSIMA GLOBAL OPPORTUNITY MONITORING ENGINE — REAL LIVE TEST EXECUTION");
  console.log("  Mode: Real-time Upstream Polling, Database Storage, Classification v2.1");
  console.log("  Timestamp:", new Date().toISOString());
  console.log("================================================================================\n");

  const sourcesToExecute = [
    "freelancer-projects",
    "workingnomads-projects",
    "weworkremotely-projects",
    "remotive-projects",
    "arbeitnow-projects",
    "hackernews-freelance",
    "ted-procurement",
    "upwork-feed",
    "craigslist-gigs",
    "reddit-opportunities",
  ];

  const rows: LiveTestRow[] = [];
  const sourceSummaries: Record<string, {
    fetched: number;
    new: number;
    duplicate: number;
    invalid: number;
    status: string;
    error?: string;
  }> = {};

  let globalRowCounter = 1;

  for (const sourceKey of sourcesToExecute) {
    console.log(`\n>>> [EXECUTING LIVE SOURCE] ${sourceKey}`);
    const adapter = projectSourceRegistry.get(sourceKey);
    if (!adapter) {
      console.log(`  ❌ Adapter not registered: ${sourceKey}`);
      sourceSummaries[sourceKey] = { fetched: 0, new: 0, duplicate: 0, invalid: 0, status: "NOT_REGISTERED" };
      continue;
    }

    const config = await prisma.sourceMonitoringConfig.findUnique({ where: { sourceKey } });
    if (!config) {
      console.log(`  ❌ Config not found in DB for: ${sourceKey}`);
      sourceSummaries[sourceKey] = { fetched: 0, new: 0, duplicate: 0, invalid: 0, status: "CONFIG_MISSING" };
      continue;
    }

    if (!config.enabled) {
      console.log(`  ⏭ Skipping disabled source (e.g. corporate employment board): ${sourceKey}`);
      sourceSummaries[sourceKey] = { fetched: 0, new: 0, duplicate: 0, invalid: 0, status: "DISABLED" };
      continue;
    }

    const start = Date.now();
    let fetchedCount = 0;
    let newCount = 0;
    let duplicateCount = 0;
    let invalidCount = 0;
    let sourceError: string | undefined;

    try {
      console.log(`  Connecting to live upstream for ${adapter.sourceName}...`);
      const fetchRes = await adapter.fetchLatest({ limit: 25 });
      const listings = fetchRes.listings || [];
      fetchedCount = listings.length;
      console.log(`  ✔ Received ${fetchedCount} live records in ${Date.now() - start}ms.`);

      for (const raw of listings) {
        try {
          const normalized = await adapter.normalizeListing(raw);
          const ingestRes = await projectIngestionService.ingestListing(raw, normalized);

          let classification = await projectIntelligenceClassifier.classify(raw, normalized);
          let score = projectScoringEngine.calculateScore({ normalized, classification });

          let ingestionStatus: "NEW" | "DUPLICATE" | "INVALID" = "NEW";
          if (ingestRes.isNew) {
            newCount++;
            ingestionStatus = "NEW";

            // Update Opportunity in DB with classification and score
            if (ingestRes.opportunityId) {
              await prisma.opportunity.update({
                where: { id: ingestRes.opportunityId },
                data: {
                  titleFa: classification.titleFa,
                  summaryFa: classification.summaryFa,
                  status: score.status as any,
                  priority: score.priority as any,
                  scoreOverall: score.overallScore,
                  scoreExplanation: score.explanation,
                  projectListing: {
                    update: {
                      intentType: classification.intent,
                      technologies: classification.technologies,
                      urgency: classification.urgency,
                      skillsFitScore: score.skillsFitScore,
                      budgetFitScore: score.budgetFitScore,
                      clientCredibilityScore: score.clientCredibilityScore,
                      feasibilityScore: score.feasibilityScore,
                      commercialAttractivenessScore: score.commercialAttractivenessScore,
                      freshnessScore: score.freshnessScore,
                    },
                  },
                },
              }).catch(() => {});
            }
          } else if (ingestRes.isDuplicate) {
            duplicateCount++;
            ingestionStatus = "DUPLICATE";
          } else {
            invalidCount++;
            ingestionStatus = "INVALID";
          }

          rows.push({
            rowNumber: globalRowCounter++,
            sourceKey: raw.sourceKey,
            sourceName: adapter.sourceName,
            externalId: raw.externalId,
            originalTitle: raw.originalTitle,
            titleFa: classification.titleFa || raw.originalTitle,
            summaryFa: classification.summaryFa || "",
            originalUrl: raw.canonicalUrl || raw.originalUrl,
            budgetRaw: raw.budgetRaw || (normalized.budgetAmount ? `${normalized.budgetAmount} ${normalized.budgetCurrency}` : "نامشخص"),
            ingestionStatus,
            intent: classification.intent,
            relevance: classification.relevance || "IRRELEVANT",
            clientIntent: classification.clientIntent || "UNKNOWN",
            commercialActionability: classification.commercialActionability || "INDIVIDUAL_ONLY",
            isQualifiedProject: classification.isQualifiedProject,
            scoreOverall: score.overallScore,
            priority: score.priority,
            technologies: (classification.technologies || []).join(", "),
            serviceCategories: (classification.serviceCategories || []).join(", "),
            ruleReasoning: classification.reasoning,
            retrievedAt: new Date().toISOString(),
          });
        } catch (itemErr: any) {
          invalidCount++;
          console.error(`    ⚠️ Item processing error (${raw.externalId}): ${itemErr.message}`);
        }
      }

      // Record successful CheckRun in DB
      await prisma.sourceCheckRun.create({
        data: {
          sourceConfigId: config.id,
          status: "COMPLETED",
          completedAt: new Date(),
          fetchedCount,
          newCount,
          duplicateCount,
          errorCount: invalidCount,
          durationMs: Date.now() - start,
        },
      });

      await prisma.sourceMonitoringConfig.update({
        where: { id: config.id },
        data: {
          lastCheckAt: new Date(),
          lastSuccessAt: new Date(),
          consecutiveFailures: 0,
          backoffUntil: null,
          healthStatus: "HEALTHY",
        },
      });

      sourceSummaries[sourceKey] = {
        fetched: fetchedCount,
        new: newCount,
        duplicate: duplicateCount,
        invalid: invalidCount,
        status: "OK",
      };
    } catch (err: any) {
      sourceError = err.message || "Unknown error";
      console.warn(`  ❌ Source check failed or blocked: ${sourceError}`);

      await prisma.sourceCheckRun.create({
        data: {
          sourceConfigId: config.id,
          status: "FAILED",
          completedAt: new Date(),
          fetchedCount: 0,
          newCount: 0,
          duplicateCount: 0,
          errorCount: 1,
          errorSummary: sourceError,
          durationMs: Date.now() - start,
        },
      });

      sourceSummaries[sourceKey] = {
        fetched: 0,
        new: 0,
        duplicate: 0,
        invalid: 1,
        status: "FAILED",
        error: sourceError,
      };
    }
  }

  // Generate CSV Artifact
  const csvHeaders = [
    "ردیف (Row)",
    "کلید منبع (SourceKey)",
    "نام منبع (SourceName)",
    "شناسه خارجی (ExternalId)",
    "عنوان اصلی (OriginalTitle)",
    "عنوان فارسی (TitleFa)",
    "خلاصه فارسی (SummaryFa)",
    "لینک پروژه (OriginalUrl)",
    "بودجه اعلامی (BudgetRaw)",
    "وضعیت ذخیره‌سازی (IngestionStatus)",
    "قصد تشخیص‌داده‌شده (Intent)",
    "ارتباط تخصصی (Relevance)",
    "قصد کارفرما (ClientIntent)",
    "اقدام‌پذیری تجاری (CommercialActionability)",
    "پروژه واجد شرایط تجاری (IsQualifiedProject)",
    "امتیاز کل (ScoreOverall)",
    "سطح اولویت (Priority)",
    "فناوری‌های شناسایی‌شده (Technologies)",
    "دسته‌های خدماتی آژانس (ServiceCategories)",
    "دلیل رول انجین (RuleReasoning)",
    "زمان دقیق دریافت (RetrievedAt)",
  ];

  const csvLines: string[] = [csvHeaders.map(sanitizeCsv).join(",")];

  for (const r of rows) {
    csvLines.push([
      sanitizeCsv(r.rowNumber),
      sanitizeCsv(r.sourceKey),
      sanitizeCsv(r.sourceName),
      sanitizeCsv(r.externalId),
      sanitizeCsv(r.originalTitle),
      sanitizeCsv(r.titleFa),
      sanitizeCsv(r.summaryFa),
      sanitizeCsv(r.originalUrl),
      sanitizeCsv(r.budgetRaw),
      sanitizeCsv(r.ingestionStatus),
      sanitizeCsv(r.intent),
      sanitizeCsv(r.relevance),
      sanitizeCsv(r.clientIntent),
      sanitizeCsv(r.commercialActionability),
      sanitizeCsv(r.isQualifiedProject ? "TRUE" : "FALSE"),
      sanitizeCsv(r.scoreOverall),
      sanitizeCsv(r.priority),
      sanitizeCsv(r.technologies),
      sanitizeCsv(r.serviceCategories),
      sanitizeCsv(r.ruleReasoning),
      sanitizeCsv(r.retrievedAt),
    ].join(","));
  }

  // Prepend UTF-8 BOM (\uFEFF) for perfect Excel Persian rendering
  const csvContent = "\uFEFF" + csvLines.join("\r\n");

  const storageDir = path.resolve(process.cwd(), "storage", "live-test-runs");
  if (!fs.existsSync(storageDir)) {
    fs.mkdirSync(storageDir, { recursive: true });
  }

  const nowStr = new Date().toISOString().replace(/[:.]/g, "-");
  const timestampedFileName = `LIVE_DISCOVERY_RUN_${nowStr}.csv`;
  const canonicalFileName = `LIVE_DISCOVERY_RUN_LATEST.csv`;

  const timestampedPath = path.join(storageDir, timestampedFileName);
  const canonicalPath = path.join(storageDir, canonicalFileName);

  fs.writeFileSync(timestampedPath, csvContent, "utf8");
  fs.writeFileSync(canonicalPath, csvContent, "utf8");

  console.log("\n================================================================================");
  console.log("  LIVE DISCOVERY TEST RUN COMPLETED SUCCESSFULLY");
  console.log("================================================================================");
  console.log(`Total Records Retrieved & Ingested: ${rows.length}`);
  console.log(`Output CSV (Timestamped): ${timestampedPath}`);
  console.log(`Output CSV (Canonical Latest): ${canonicalPath}`);
  console.log("\nSource Breakdown:");
  for (const [k, v] of Object.entries(sourceSummaries)) {
    console.log(`  - ${k}: Status=${v.status}, Fetched=${v.fetched}, New=${v.new}, Dup=${v.duplicate}, Err=${v.invalid} ${v.error ? `(${v.error})` : ""}`);
  }

  // Also trigger daily report generation
  try {
    const dailyReportRes = await dailyReportService.generateDailyReport({ forceRegenerate: true });
    console.log(`\nDaily Report Generated: ${dailyReportRes.filePath} (Records: ${dailyReportRes.recordCount})`);
  } catch (dErr: any) {
    console.warn(`Daily report generation warning: ${dErr.message}`);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());

