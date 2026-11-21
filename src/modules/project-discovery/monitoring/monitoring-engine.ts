import prisma from "@/lib/db/prisma";
import { projectSourceRegistry } from "../adapters/registry";
import { projectIngestionService } from "../ingestion/ingestion-service";
import { projectIntelligenceClassifier } from "../classification/classifier";
import { projectScoringEngine } from "../scoring/scoring-engine";
import { notificationService } from "../notifications/notification-service";
import { projectProposalEngine } from "../outreach/project-proposal-engine";
import { dailyReportService } from "../reports/daily-report-service";
import { calculateTehranReportWindow } from "../reports/report-window";
import logger from "@/lib/logger";

export interface SourceCheckSummary {
  sourceKey: string;
  success: boolean;
  fetchedCount: number;
  newCount: number;
  duplicateCount: number;
  errorCount: number;
  durationMs: number;
  error?: string;
}

export class GlobalOpportunityMonitoringEngine {
  private isRunning = false;
  private monitorInterval: NodeJS.Timeout | null = null;

  async initialize(): Promise<void> {
    logger.info("[MonitoringEngine] Initializing Global Opportunity Monitoring Engine...");
    // 1. Sync registered adapters to DB configs
    const syncedCount = await projectSourceRegistry.syncDatabaseConfigs();
    logger.info(`[MonitoringEngine] Synced ${syncedCount} source configurations in database.`);

    // 2. Log system event
    await prisma.monitoringEvent.create({
      data: {
        eventType: "WORKER_STARTED",
        severity: "INFO",
        message: "Global Opportunity Monitoring Engine worker initialized successfully.",
        details: { syncedSources: syncedCount },
      },
    }).catch(() => {});
  }

  /**
   * Run a single source check cycle for all sources that are due for polling
   */
  async runDueSourceChecks(): Promise<SourceCheckSummary[]> {
    const now = new Date();

    // Query sources that are enabled, not in active backoff, and whose interval has elapsed
    const configs = await prisma.sourceMonitoringConfig.findMany({
      where: {
        enabled: true,
        circuitBreakerOpen: false,
        OR: [
          { backoffUntil: null },
          { backoffUntil: { lte: now } },
        ],
      },
    });

    // User Priority Mandate:
    // 1. Iran FIRST (Divar, Ponisha, Karlancer, Iranian portals)
    // 2. Turkey & Sahibinden (https://secure.sahibinden.com/)
    // 3. Middle East / UAE / Dubai / Iraq / Saudi / Qatar (Arab countries)
    // 4. Rest of the world (Global / European / American / Asian portals)
    const getSourcePriority = (key: string): number => {
      // 1. Iran FIRST
      if (["divar-projects", "ponisha-telegram", "karlancer-telegram"].includes(key)) return 1;
      if (key.includes("iran") || key.includes("divar") || key.includes("ponisha") || key.includes("karlancer")) return 1;
      
      // 2. Turkey & Sahibinden
      if (key === "sahibinden-turkey" || key.includes("sahibinden")) return 2;
      if (key.includes("turkey") || key.includes("turk")) return 2;

      // 3. Middle East / UAE / Dubai / Iraq / Saudi / Qatar (Category 13 Arab countries)
      if (key.startsWith("b-13-") || key.includes("dubai") || key.includes("uae") || key.includes("saudi") || key.includes("iraq") || key.includes("qatar")) return 3;
      if (key === "social-web-radar") return 3;

      // 4. Global / European portals / rest of the world
      return 4;
    };

    const sortedConfigs = [...configs].sort(
      (a, b) => getSourcePriority(a.sourceKey) - getSourcePriority(b.sourceKey)
    );

    const summaries: SourceCheckSummary[] = [];
    const MAX_CHECKS_PER_CYCLE = 15; // Smooth rotation to avoid starving background outreach tasks

    for (const config of sortedConfigs) {
      if (summaries.length >= MAX_CHECKS_PER_CYCLE) {
        break;
      }

      // Check if pollIntervalSeconds has elapsed since lastCheckAt
      if (config.lastCheckAt) {
        const elapsedSec = (now.getTime() - config.lastCheckAt.getTime()) / 1000;
        if (elapsedSec < config.pollIntervalSeconds) {
          continue; // Not due yet
        }
      }

      const summary = await this.executeSourceCheck(config.sourceKey);
      summaries.push(summary);
    }

    // User Mandate: Always prioritize project ads (Motor B) and dispatch outreach to all newly discovered listings with direct contact
    try {
      await projectProposalEngine.dispatchPendingProjectOutreach(5);
    } catch (dispErr: any) {
      logger.warn(`[MonitoringEngine] Pending project outreach error: ${dispErr.message}`);
    }

    // Check if 18:00 Asia/Tehran daily report should run
    await this.checkDailyReportSchedule();

    return summaries;
  }

  /**
   * Executes a safe, bounded monitoring run for a specific source adapter
   */
  async executeSourceCheck(sourceKey: string): Promise<SourceCheckSummary> {
    const start = Date.now();
    const adapter = projectSourceRegistry.get(sourceKey);

    const config = await prisma.sourceMonitoringConfig.findUnique({
      where: { sourceKey },
    });

    if (!adapter || !config) {
      return {
        sourceKey,
        success: false,
        fetchedCount: 0,
        newCount: 0,
        duplicateCount: 0,
        errorCount: 1,
        durationMs: Date.now() - start,
        error: `Adapter or config not found for ${sourceKey}`,
      };
    }

    // Create CheckRun record in DB
    const checkRun = await prisma.sourceCheckRun.create({
      data: {
        sourceConfigId: config.id,
        status: "RUNNING",
        startedAt: new Date(),
      },
    });

    let fetchedCount = 0;
    let newCount = 0;
    let duplicateCount = 0;
    let errorCount = 0;
    let errorSummary: string | undefined;

    try {
      logger.info(`[MonitoringEngine] Polling source: ${sourceKey} (cursor: ${config.cursor || "none"})`);

      // 1. Fetch raw listings from adapter
      const fetchRes = await adapter.fetchLatest({
        cursor: config.cursor || undefined,
        limit: 25,
      });

      fetchedCount = fetchRes.fetchedCount;
      const listings = fetchRes.listings || [];

      // 2. Process each listing through ingestion pipeline
      for (const raw of listings) {
        try {
          const normalized = await adapter.normalizeListing(raw);
          const ingestRes = await projectIngestionService.ingestListing(raw, normalized);

          if (ingestRes.isNew) {
            newCount++;

            // Perform classification and scoring for brand new opportunities
            try {
              const classification = await projectIntelligenceClassifier.classify(raw, normalized);
              const score = projectScoringEngine.calculateScore({ normalized, classification });

              await prisma.opportunity.update({
                where: { id: ingestRes.opportunityId },
                data: {
                  titleFa: classification.titleFa,
                  summaryFa: classification.summaryFa,
                  status: score.status as any,
                  priority: score.priority as any,
                  scoreOverall: score.overallScore,
                  scoreExplanation: score.explanation,
                  hasDirectContact: score.hasDirectContact ?? false,
                  directContactScore: score.directContactScore ?? 0,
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
                      hasDirectContact: score.hasDirectContact ?? false,
                      directContactScore: score.directContactScore ?? 0,
                    },
                  },
                },
              });

              // Formulate proposal: ALWAYS generate and outreach if direct communication capability exists
              let aiProposal: any = null;
              const hasDirectContact = Boolean(
                score.hasDirectContact ||
                (ingestRes as any).hasDirectContact ||
                (score.directContactScore && score.directContactScore > 0)
              );
              const isSelfPromotion = classification.intent === "SELF_PROMOTION";

              const shouldGenerateProposal =
                !isSelfPromotion &&
                (hasDirectContact || score.status !== "ARCHIVED" || classification.isQualifiedProject);

              if (shouldGenerateProposal) {
                try {
                  aiProposal = await projectProposalEngine.generateProposal(ingestRes.opportunityId);
                  logger.info(`[MonitoringEngine] AI proposal formulated for ${ingestRes.opportunityId} [Channel: ${aiProposal.channel}, Status: ${aiProposal.outreachStatus}]`);
                } catch (propErr: any) {
                  logger.warn(`[MonitoringEngine] AI proposal generation deferred: ${propErr.message}`);
                }
              }

              // Dispatch immediate alert if qualified (accompanied by the full AI proposal)
              await notificationService.notifyIfQualified(ingestRes.opportunityId, {
                aiProposalText: aiProposal?.body,
                aiProposalSubject: aiProposal?.subject,
                outreachChannel: aiProposal?.channel,
                outreachStatus: aiProposal?.outreachStatus,
              });
            } catch (classErr: any) {
              logger.warn(`[MonitoringEngine] AI classification deferred for ${ingestRes.opportunityId}: ${classErr.message}`);
            }
          } else if (ingestRes.isDuplicate) {
            duplicateCount++;
          }
        } catch (itemErr: any) {
          errorCount++;
          logger.error(`[MonitoringEngine] Item error on ${sourceKey}: ${itemErr.message}`);
        }
      }

      // 3. Update CheckRun and Config on success
      const durationMs = Date.now() - start;
      await prisma.sourceCheckRun.update({
        where: { id: checkRun.id },
        data: {
          status: "COMPLETED",
          completedAt: new Date(),
          fetchedCount,
          newCount,
          duplicateCount,
          errorCount,
          checkpoint: fetchRes.nextCursor,
          durationMs,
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
          cursor: fetchRes.nextCursor || config.cursor,
          lastErrorMessage: null,
        },
      });

      logger.info(`[MonitoringEngine] Completed check for ${sourceKey}: ${newCount} new, ${duplicateCount} dup in ${durationMs}ms`);

      return {
        sourceKey,
        success: true,
        fetchedCount,
        newCount,
        duplicateCount,
        errorCount,
        durationMs,
      };
    } catch (err: any) {
      errorSummary = err.message || "Unknown source fetch error";
      const durationMs = Date.now() - start;
      const nextFailures = config.consecutiveFailures + 1;

      // Exponential backoff: 2^failures * 60 seconds (max 2 hours)
      const backoffSec = Math.min(Math.pow(2, nextFailures) * 60, 7200);
      const backoffUntil = new Date(Date.now() + backoffSec * 1000);
      const circuitBreakerOpen = nextFailures >= 5;

      await prisma.sourceCheckRun.update({
        where: { id: checkRun.id },
        data: {
          status: "FAILED",
          completedAt: new Date(),
          errorCount: 1,
          errorSummary,
          durationMs,
        },
      });

      await prisma.sourceMonitoringConfig.update({
        where: { id: config.id },
        data: {
          lastCheckAt: new Date(),
          lastFailureAt: new Date(),
          consecutiveFailures: nextFailures,
          backoffUntil,
          circuitBreakerOpen,
          healthStatus: circuitBreakerOpen ? "ERROR" : "DEGRADED",
          lastErrorMessage: errorSummary,
        },
      });

      if (circuitBreakerOpen) {
        await prisma.monitoringEvent.create({
          data: {
            sourceKey,
            eventType: "CIRCUIT_BREAKER_TRIPPED",
            severity: "ERROR",
            message: `Circuit breaker tripped for source ${sourceKey} after ${nextFailures} consecutive failures: ${errorSummary}`,
            details: { consecutiveFailures: nextFailures, backoffUntil: backoffUntil.toISOString() },
          },
        }).catch(() => {});
      }

      logger.warn(`[MonitoringEngine] Source check failed for ${sourceKey}: ${errorSummary} (Backoff for ${backoffSec}s)`);

      return {
        sourceKey,
        success: false,
        fetchedCount: 0,
        newCount: 0,
        duplicateCount: 0,
        errorCount: 1,
        durationMs,
        error: errorSummary,
      };
    }
  }

  /**
   * Checks if current Tehran time reached daily report time (default 23:55+ or configured hour)
   * and today's report has not been generated yet
   */
  async checkDailyReportSchedule(): Promise<boolean> {
    const now = new Date();
    const window = calculateTehranReportWindow(now);

    const targetHour = process.env.DAILY_REPORT_HOUR ? parseInt(process.env.DAILY_REPORT_HOUR, 10) : 23;
    const targetMinute = process.env.DAILY_REPORT_MINUTE ? parseInt(process.env.DAILY_REPORT_MINUTE, 10) : 55;

    // Get current hour and minute in Tehran
    const tehranParts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Tehran",
      hour: "numeric",
      minute: "numeric",
      hour12: false,
    }).formatToParts(now);

    const tehranHour = parseInt(tehranParts.find((p) => p.type === "hour")?.value || "0", 10);
    const tehranMinute = parseInt(tehranParts.find((p) => p.type === "minute")?.value || "0", 10);

    const isDue = tehranHour > targetHour || (tehranHour === targetHour && tehranMinute >= targetMinute);

    if (isDue) {
      const existingReport = await prisma.dailyReport.findFirst({
        where: { reportDate: window.reportDateStr, status: "COMPLETED" },
      });

      if (!existingReport) {
        logger.info(`[MonitoringEngine] End of day reached (${tehranHour}:${tehranMinute} Asia/Tehran). Triggering daily report for ${window.reportDateStr}...`);
        await dailyReportService.generateDailyReport();
        return true;
      }
    }

    return false;
  }

  /**
   * Starts persistent monitoring loop (e.g. for worker process)
   */
  startContinuousMonitoring(intervalSeconds: number = 60) {
    if (this.isRunning) return;
    this.isRunning = true;
    logger.info(`[MonitoringEngine] Starting continuous monitoring loop (${intervalSeconds}s interval)...`);

    // Run first cycle immediately
    this.runDueSourceChecks().catch((err: any) => {
      logger.error(`[MonitoringEngine] Error in initial monitoring cycle: ${err.message}`);
    });

    this.monitorInterval = setInterval(async () => {
      try {
        await this.runDueSourceChecks();
      } catch (err: any) {
        logger.error(`[MonitoringEngine] Error in monitoring cycle: ${err.message}`);
      }
    }, intervalSeconds * 1000);
  }

  stopContinuousMonitoring() {
    if (this.monitorInterval) {
      clearInterval(this.monitorInterval);
      this.monitorInterval = null;
    }
    this.isRunning = false;
    logger.info("[MonitoringEngine] Continuous monitoring stopped.");
  }
}

export const globalOpportunityMonitoringEngine = new GlobalOpportunityMonitoringEngine();
export default globalOpportunityMonitoringEngine;

