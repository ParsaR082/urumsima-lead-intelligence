import { Worker, Job } from "bullmq";
import { getRedisClient } from "../src/lib/redis/client";
import { QUEUE_NAMES } from "../src/lib/queue/bullmq";
import prisma from "../src/lib/db/prisma";
import { getProvider } from "../src/modules/discovery/providers";
import { getProviderAdapter } from "../src/modules/sources/adapters";
import { ingestBusinessLead, ingestProjectListing } from "../src/modules/opportunity/ingestion-service";
import { processAndSaveDiscoveredLead } from "../src/modules/lead-management/lead-service";
import { runWebsiteAudit } from "../src/modules/website-analysis/audit-service";
import { analyzeLeadWithGemini, analyzeOpportunityWithGemini } from "../src/modules/ai-scoring/gemini-service";
import { globalOpportunityMonitoringEngine } from "../src/modules/project-discovery/monitoring/monitoring-engine";
import { globalBusinessMonitoringEngine } from "../src/modules/discovery/monitoring/business-monitoring-engine";
import { whatsappClient } from "../src/modules/project-discovery/notifications/whatsapp-client";
import { imapReplyListener } from "../src/modules/outreach/imap-reply-listener";
import { businessOutreachEngine } from "../src/modules/ai-outreach/business-outreach-engine";
import logger from "../src/lib/logger";
import dotenv from "dotenv";

dotenv.config();

const connection = getRedisClient();

logger.info("Initializing UrumSima Background Workers (V2 Dual-Engine)...");

// 1. Discovery Worker (Supports Business and Project Engines)
const discoveryWorker = new Worker(
  QUEUE_NAMES.DISCOVERY,
  async (job: Job) => {
    logger.info(`[DiscoveryWorker] Processing job ${job.id}`, { name: job.name, data: job.data });
    const { campaignId, providerSubRunId, providerKey, discoveryMode, input, jobRunId } = job.data;

    if (jobRunId) {
      await prisma.jobRun.update({
        where: { id: jobRunId },
        data: { status: "ACTIVE", startedAt: new Date() },
      });
    }

    if (campaignId) {
      await prisma.campaign.update({
        where: { id: campaignId },
        data: { status: "RUNNING", startedAt: new Date() },
      }).catch(() => {});
    }

    if (providerSubRunId) {
      await prisma.providerSubRun.update({
        where: { id: providerSubRunId },
        data: { status: "RUNNING", startedAt: new Date() },
      }).catch(() => {});
    }

    try {
      let discoveredCount = 0;
      let newCount = 0;
      let duplicateCount = 0;

      // 1. Check if V2 Provider Adapter exists
      const adapter = getProviderAdapter(providerKey);

      if (adapter) {
        logger.info(`[DiscoveryWorker] Using V2 adapter ${adapter.id} (${adapter.displayName}) for mode: ${discoveryMode || adapter.domain}`);

        if (discoveryMode === "PROJECT" || adapter.domain === "project" || adapter.domain === "procurement" || adapter.domain === "employment") {
          // Project Discovery Flow
          const projectAdapter = adapter as any;
          const results = await projectAdapter.search(input || {});
          discoveredCount = results.length;
          logger.info(`[DiscoveryWorker] V2 Project Adapter returned ${discoveredCount} results`);

          for (let i = 0; i < results.length; i++) {
            const item = results[i];
            const ingestRes = await ingestProjectListing(item, campaignId, providerSubRunId);
            if (ingestRes.isNew) newCount++;
            else duplicateCount++;

            const progressPercent = Math.round(((i + 1) / (results.length || 1)) * 100);
            await job.updateProgress(progressPercent);
          }
        } else {
          // Business Discovery Flow
          const businessAdapter = adapter as any;
          const results = await businessAdapter.search(input || {});
          discoveredCount = results.length;
          logger.info(`[DiscoveryWorker] V2 Business Adapter returned ${discoveredCount} results`);

          for (let i = 0; i < results.length; i++) {
            const item = results[i];
            const ingestRes = await ingestBusinessLead(item, campaignId, providerSubRunId);
            if (ingestRes.isNew) newCount++;
            else duplicateCount++;

            const progressPercent = Math.round(((i + 1) / (results.length || 1)) * 100);
            await job.updateProgress(progressPercent);
          }
        }
      } else {
        // Fallback: Legacy Provider
        const legacyProvider = getProvider(providerKey);
        if (!legacyProvider) {
          throw new Error(`Provider "${providerKey}" not found in V2 adapters or legacy registry`);
        }

        const results = await legacyProvider.search(input);
        discoveredCount = results.length;
        logger.info(`[DiscoveryWorker] Legacy Provider returned ${discoveredCount} results`);

        for (let i = 0; i < results.length; i++) {
          const item = results[i];
          const saveResult = await processAndSaveDiscoveredLead(item, campaignId);
          if (saveResult.isNew) newCount++;
          else duplicateCount++;

          const progressPercent = Math.round(((i + 1) / results.length) * 100);
          await job.updateProgress(progressPercent);
        }
      }

      // Update ProviderSubRun stats
      if (providerSubRunId) {
        await prisma.providerSubRun.update({
          where: { id: providerSubRunId },
          data: {
            status: "COMPLETED",
            recordsDiscovered: discoveredCount,
            recordsNew: newCount,
            recordsDuplicate: duplicateCount,
            completedAt: new Date(),
          },
        }).catch(() => {});
      }

      // Update Campaign progress
      if (campaignId) {
        await prisma.campaign.update({
          where: { id: campaignId },
          data: {
            status: "COMPLETED",
            completedAt: new Date(),
            progress: {
              discovered: discoveredCount,
              duplicates: duplicateCount,
              processed: discoveredCount,
              total: discoveredCount,
            },
          },
        }).catch(() => {});
      }

      // Update JobRun status
      if (jobRunId) {
        await prisma.jobRun.update({
          where: { id: jobRunId },
          data: {
            status: "COMPLETED",
            progress: 100,
            completedAt: new Date(),
            result: { discoveredCount, newCount, duplicateCount },
          },
        }).catch(() => {});
      }

      return { discoveredCount, newCount, duplicateCount };
    } catch (err: any) {
      logger.error(`[DiscoveryWorker] Job ${job.id} failed`, { error: err.message });

      if (providerSubRunId) {
        await prisma.providerSubRun.update({
          where: { id: providerSubRunId },
          data: {
            status: "FAILED",
            lastError: err.message,
            errorCount: 1,
            completedAt: new Date(),
          },
        }).catch(() => {});
      }

      if (campaignId) {
        await prisma.campaign.update({
          where: { id: campaignId },
          data: { status: "FAILED" },
        }).catch(() => {});
      }

      if (jobRunId) {
        await prisma.jobRun.update({
          where: { id: jobRunId },
          data: { status: "FAILED", errorMessage: err.message },
        }).catch(() => {});
      }

      throw err;
    }
  },
  {
    connection,
    concurrency: parseInt(process.env.DISCOVERY_CONCURRENCY || "2", 10),
  }
);

// 2. Website Audit Worker (Supports V2 Opportunity and V1 Lead)
const auditWorker = new Worker(
  QUEUE_NAMES.WEBSITE_AUDIT,
  async (job: Job) => {
    logger.info(`[AuditWorker] Processing job ${job.id}`, { data: job.data });
    const { leadId, opportunityId, targetId, url, jobRunId, allowLocalhost } = job.data;
    const resolvedTargetId = opportunityId || targetId || leadId;

    if (!resolvedTargetId) {
      throw new Error("Audit job missing opportunityId, targetId, or leadId");
    }

    if (jobRunId) {
      await prisma.jobRun.update({
        where: { id: jobRunId },
        data: { status: "ACTIVE", startedAt: new Date() },
      });
    }

    try {
      const result = await runWebsiteAudit(resolvedTargetId, url, !!allowLocalhost);

      if (jobRunId) {
        await prisma.jobRun.update({
          where: { id: jobRunId },
          data: {
            status: "COMPLETED",
            progress: 100,
            completedAt: new Date(),
            result: {
              technicalScore: result.technicalScore,
              seoScore: result.seoScore,
              findingsCount: result.findings.length,
            },
          },
        });
      }

      return result;
    } catch (err: any) {
      logger.error(`[AuditWorker] Job ${job.id} failed`, { error: err.message });
      if (jobRunId) {
        await prisma.jobRun.update({
          where: { id: jobRunId },
          data: { status: "FAILED", errorMessage: err.message },
        });
      }
      throw err;
    }
  },
  {
    connection,
    concurrency: parseInt(process.env.AUDIT_CONCURRENCY || "2", 10),
  }
);

// 3. AI Analysis Worker (Supports V2 Opportunity and V1 Lead)
const aiWorker = new Worker(
  QUEUE_NAMES.AI_ANALYSIS,
  async (job: Job) => {
    logger.info(`[AiWorker] Processing job ${job.id}`, { data: job.data });
    const { leadId, opportunityId, targetId, jobRunId, forceReanalyze, language } = job.data;
    const resolvedTargetId = opportunityId || targetId || leadId;

    if (!resolvedTargetId) {
      throw new Error("AI analysis job missing opportunityId, targetId, or leadId");
    }

    if (jobRunId) {
      await prisma.jobRun.update({
        where: { id: jobRunId },
        data: { status: "ACTIVE", startedAt: new Date() },
      });
    }

    try {
      // Check if target is an Opportunity
      const opp = await prisma.opportunity.findUnique({
        where: { id: resolvedTargetId },
      });

      let result: any;
      if (opp) {
        result = await analyzeOpportunityWithGemini(resolvedTargetId, { forceReanalyze, language });
      } else {
        result = await analyzeLeadWithGemini(resolvedTargetId, { forceReanalyze, language });
      }

      if (jobRunId) {
        await prisma.jobRun.update({
          where: { id: jobRunId },
          data: {
            status: "COMPLETED",
            progress: 100,
            completedAt: new Date(),
            result: {
              opportunityScore: result.analysis.opportunityScore,
              fromCache: result.fromCache,
            },
          },
        });
      }

      return result;
    } catch (err: any) {
      logger.error(`[AiWorker] Job ${job.id} failed`, { error: err.message });
      if (jobRunId) {
        await prisma.jobRun.update({
          where: { id: jobRunId },
          data: { status: "FAILED", errorMessage: err.message },
        });
      }
      throw err;
    }
  },
  {
    connection,
    concurrency: parseInt(process.env.AI_CONCURRENCY || "2", 10),
  }
);

// Log worker startup
discoveryWorker.on("ready", () => logger.info("Discovery worker is listening for jobs."));
auditWorker.on("ready", () => logger.info("Website audit worker is listening for jobs."));
aiWorker.on("ready", () => logger.info("AI analysis worker is listening for jobs."));

// Start Global Opportunity Monitoring Engine (Continuous Worldwide Poller - Motor B)
globalOpportunityMonitoringEngine.initialize().then(() => {
  globalOpportunityMonitoringEngine.startContinuousMonitoring(60);
  if (process.env.WHATSAPP_ENABLED === "true") {
    const startWorkerWhatsAppWhenPaired = () => {
      if (whatsappClient.hasCredentials()) {
        whatsappClient.init().catch((waErr: any) => {
          logger.warn(`[Worker] WhatsApp client background init: ${waErr.message}`);
        });
      } else {
        // Wait until user scans the QR code in the web UI so app & worker don't collide on pairing
        setTimeout(startWorkerWhatsAppWhenPaired, 10000);
      }
    };
    startWorkerWhatsAppWhenPaired();
  }

  // Start IMAP incoming client reply listener (monitors replies & alerts via email + whatsapp)
  imapReplyListener.start(45);

  // User Mandate: Always prioritize project ads (Motor B), and selectively outreach to top-tier businesses (Motor A, score >= 75)
  logger.info("[Worker] Motor B (Project Discovery & Tender Engine) is active with top priority.");
  runHighValueBusinessOutreachLoop();
}).catch((err) => {
  logger.error("[Worker] Failed to start Global Opportunity Monitoring Engine", { error: err.message });
});

let businessOutreachTimer: NodeJS.Timeout | null = null;
async function runHighValueBusinessOutreachLoop() {
  logger.info("[Worker] Starting background selective high-value business leads outreach loop (score >= 75, polling every 120s)...");
  
  const tick = async () => {
    try {
      // Conservative batch of 5 top-scoring leads to avoid competing with Motor B priority
      const res = await businessOutreachEngine.processBatchPendingLeads(5);
      if (res.processed > 0) {
        logger.info(`[Worker] Selective Business Outreach (Score >= 75): ${res.processed} high-value businesses processed (${res.emailed} sent, ${res.drafted} prepared)`);
      }
    } catch (err: any) {
      logger.warn(`[Worker] High-value Business Outreach loop error: ${err.message}`);
    }
  };

  // Staggered startup: wait 15 seconds after boot so Motor B has complete initial bandwidth
  setTimeout(tick, 15000);
  businessOutreachTimer = setInterval(tick, 120000);
}

// Graceful shutdown
async function shutdown() {
  logger.info("Stopping all background workers...");
  if (businessOutreachTimer) clearInterval(businessOutreachTimer);
  globalOpportunityMonitoringEngine.stopContinuousMonitoring();
  await globalBusinessMonitoringEngine.stop();
  await imapReplyListener.stop();
  await Promise.all([discoveryWorker.close(), auditWorker.close(), aiWorker.close()]);
  await prisma.$disconnect();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
