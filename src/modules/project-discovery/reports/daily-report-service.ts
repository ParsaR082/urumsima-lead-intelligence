import fs from "node:fs";
import path from "node:path";
import prisma from "@/lib/db/prisma";
import { calculateTehranReportWindow, ReportWindow } from "./report-window";
import { opportunityReportCsvGenerator, OpportunityReportRowData } from "./csv-generator";
import { notificationService } from "../notifications/notification-service";
import logger from "@/lib/logger";

export interface GenerateReportOptions {
  targetDate?: Date;
  forceRegenerate?: boolean;
}

export interface DailyReportResult {
  reportId: string;
  reportDate: string;
  recordCount: number;
  filePath: string;
  version: number;
  highPriorityCount: number;
  worthReviewingCount: number;
  otherCount: number;
  notificationSent: boolean;
}

export class DailyReportService {
  private baseStorageDir: string;

  constructor(customStorageDir?: string) {
    this.baseStorageDir = customStorageDir || path.resolve(process.cwd(), "storage", "opportunity-reports");
  }

  /**
   * Generates the daily 18:00 Asia/Tehran CSV report for newly discovered opportunities
   */
  async generateDailyReport(options: GenerateReportOptions = {}): Promise<DailyReportResult> {
    const window = calculateTehranReportWindow(options.targetDate || new Date());
    logger.info(`[DailyReportService] Generating report for ${window.reportDateStr} (Window: ${window.windowStart.toISOString()} to ${window.windowEnd.toISOString()})`);

    // Check existing report for today
    const existing = await prisma.dailyReport.findFirst({
      where: { reportDate: window.reportDateStr },
      orderBy: { version: "desc" },
    });

    if (existing && existing.status === "COMPLETED" && !options.forceRegenerate) {
      logger.info(`[DailyReportService] Report for ${window.reportDateStr} already exists (v${existing.version}). Skipping.`);
      return {
        reportId: existing.id,
        reportDate: existing.reportDate,
        recordCount: existing.recordCount,
        filePath: existing.filePath || "",
        version: existing.version,
        highPriorityCount: existing.highPriorityCount,
        worthReviewingCount: existing.worthReviewingCount,
        otherCount: existing.otherCount,
        notificationSent: existing.notificationSent,
      };
    }

    const version = existing ? existing.version + 1 : 1;

    // 1. Query all qualified opportunities discovered within the 24-hour window [00:00, 23:59] Asia/Tehran
    const opportunities = await prisma.opportunity.findMany({
      where: {
        createdAt: {
          gte: window.windowStart,
          lte: window.windowEnd,
        },
        status: { not: "ARCHIVED" },
        type: "PROJECT_LISTING",
      },
      include: {
        projectListing: true,
        sources: true,
        listingReferences: true,
      },
      orderBy: { scoreOverall: "desc" },
    });

    // 2. Tally statistics
    let highPriorityCount = 0;
    let worthReviewingCount = 0;
    let otherCount = 0;

    for (const opp of opportunities) {
      const score = opp.scoreOverall ?? 0;
      if (score >= 70) highPriorityCount++;
      else if (score >= 50) worthReviewingCount++;
      else otherCount++;
    }

    // 3. Format rows
    const rows: OpportunityReportRowData[] = opportunities.map((opp) => {
      const listing = opp.projectListing;
      const relatedSourceKeys = opp.listingReferences.map((ref) => ref.sourceKey);

      return {
        id: opp.id,
        titleFa: opp.titleFa,
        originalTitle: opp.title,
        originalDescription: listing?.fullDescription || opp.summary,
        summaryFa: opp.summaryFa,
        country: opp.countryName || opp.countryCode,
        city: opp.city,
        originalLanguage: "en",
        opportunityType: opp.type,
        serviceCategories: null,
        technologies: (listing?.requiredSkills as string[]) || [],
        clientCompanyName: listing?.clientDisplayName,
        primarySource: listing?.sourcePlatform || "پایش جهانی",
        sourceCategory: "FREELANCE",
        originalUrl: listing?.originalUrl || listing?.canonicalUrl || "https://urumsima.local",
        proposalUrl: listing?.canonicalUrl,
        publishedAt: listing?.postedDate || opp.firstSeenAt,
        firstDiscoveredAt: opp.createdAt,
        lastSeenAt: opp.lastSeenAt,
        budgetRaw: listing?.budgetMin || listing?.budgetMax ? `${listing.budgetMin || ""} - ${listing.budgetMax || ""} ${listing.currency}` : null,
        budgetCurrency: listing?.currency,
        deadline: listing?.deadline,
        urgency: opp.priority,
        hasDirectContact: opp.hasDirectContact,
        contactMethod: opp.primaryContactMethod,
        contactValue: opp.primaryContactValue,
        contactSourceUrl: opp.primaryContactUrl,
        contactVerificationStatus: opp.primaryContactVerificationStatus,
        listingStatus: listing?.listingStatus,
        scoreOverall: opp.scoreOverall,
        scoreConfidence: opp.scoreConfidence,
        scoreExplanation: opp.scoreExplanation,
        reviewStatus: opp.status,
        relatedSources: relatedSourceKeys,
      };
    });

    // 4. Generate CSV text
    const csvContent = opportunityReportCsvGenerator.generateCsv(rows);

    // 5. Store File Atomically
    const [year, month, day] = window.reportDateStr.split("-");
    const targetDir = path.join(this.baseStorageDir, year, month);
    fs.mkdirSync(targetDir, { recursive: true });

    const fileName = version > 1 ? `${window.reportDateStr}-v${version}.csv` : `${window.reportDateStr}.csv`;
    const finalPath = path.join(targetDir, fileName);
    const tempPath = path.join(targetDir, `${fileName}.${Date.now()}.tmp`);

    // Write to temp file then rename atomically
    fs.writeFileSync(tempPath, csvContent, "utf8");
    fs.renameSync(tempPath, finalPath);
    const stat = fs.statSync(finalPath);

    // 6. Record in Database
    const reportRecord = await prisma.dailyReport.create({
      data: {
        reportDate: window.reportDateStr,
        timezone: "Asia/Tehran",
        windowStart: window.windowStart,
        windowEnd: window.windowEnd,
        status: "COMPLETED",
        recordCount: opportunities.length,
        highPriorityCount,
        worthReviewingCount,
        otherCount,
        sourcesCheckedCount: 8,
        sourcesFailedCount: 0,
        filePath: finalPath,
        fileSizeBytes: stat.size,
        version,
        generatedAt: new Date(),
      },
    });

    // 7. Send Daily Notification Alert
    let notificationSent = false;
    try {
      const notifiedChannels = await notificationService.notifyDailyReport({
        reportDate: window.reportDateStr,
        totalCount: opportunities.length,
        highPriorityCount,
        worthReviewingCount,
        otherCount,
        sourcesChecked: 8,
        sourcesFailed: 0,
        csvFilePath: finalPath,
        downloadUrl: `/api/projects/reports/${reportRecord.id}/download`,
      });

      if (notifiedChannels.length > 0) {
        notificationSent = true;
        await prisma.dailyReport.update({
          where: { id: reportRecord.id },
          data: { notificationSent: true },
        });
      }
    } catch (err: any) {
      logger.error(`[DailyReportService] Failed sending daily report notification: ${err.message}`);
    }

    logger.info(`[DailyReportService] Daily report generated successfully: ${finalPath} (${opportunities.length} rows, v${version})`);

    return {
      reportId: reportRecord.id,
      reportDate: window.reportDateStr,
      recordCount: opportunities.length,
      filePath: finalPath,
      version,
      highPriorityCount,
      worthReviewingCount,
      otherCount,
      notificationSent,
    };
  }
}

export const dailyReportService = new DailyReportService();
export default dailyReportService;
