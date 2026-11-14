import { Worker, Job } from "bullmq";
import { getRedisClient } from "../src/lib/redis/client";
import { QUEUE_NAMES } from "../src/lib/queue/bullmq";
import prisma from "../src/lib/db/prisma";
import { getProvider } from "../src/modules/discovery/providers";
import { processAndSaveDiscoveredLead } from "../src/modules/lead-management/lead-service";
import { runWebsiteAudit } from "../src/modules/website-analysis/audit-service";
import { analyzeLeadWithGemini } from "../src/modules/ai-scoring/gemini-service";
import logger from "../src/lib/logger";
import dotenv from "dotenv";

dotenv.config();

const connection = getRedisClient();

logger.info("Initializing UrumSima Background Workers...");

// 1. Discovery Worker
const discoveryWorker = new Worker(
  QUEUE_NAMES.DISCOVERY,
  async (job: Job) => {
    logger.info(`[DiscoveryWorker] Processing job ${job.id}`, { name: job.name, data: job.data });
    const { campaignId, providerKey, input, jobRunId } = job.data;

    if (jobRunId) {
      await prisma.jobRun.update({
        where: { id: jobRunId },
        data: { status: "ACTIVE", startedAt: new Date() },
      });
    }

    if (campaignId) {
      const camp = await prisma.campaign.findUnique({ where: { id: campaignId } });
      if (camp) {
        await prisma.campaign.update({
          where: { id: campaignId },
          data: { status: "RUNNING", startedAt: new Date() },
        });
      }
    }

    try {
      const provider = getProvider(providerKey);
      if (!provider) {
        throw new Error(`Provider "${providerKey}" not found`);
      }

      const results = await provider.search(input);
      logger.info(`[DiscoveryWorker] Found ${results.length} raw results from ${providerKey}`);

      let discoveredCount = 0;
      let duplicateCount = 0;

      for (let i = 0; i < results.length; i++) {
        const item = results[i];
        const saveResult = await processAndSaveDiscoveredLead(item, campaignId);
        if (saveResult.isNew) {
          discoveredCount++;
        } else {
          duplicateCount++;
        }

        const progressPercent = Math.round(((i + 1) / results.length) * 100);
        await job.updateProgress(progressPercent);

        if (campaignId) {
          await prisma.campaign.update({
            where: { id: campaignId },
            data: {
              progress: {
                discovered: discoveredCount,
                duplicates: duplicateCount,
                processed: i + 1,
                total: results.length,
              },
            },
          }).catch(() => {});
        }
      }

      if (campaignId) {
        await prisma.campaign.update({
          where: { id: campaignId },
          data: {
            status: "COMPLETED",
            completedAt: new Date(),
          },
        }).catch(() => {});
      }

      if (jobRunId) {
        await prisma.jobRun.update({
          where: { id: jobRunId },
          data: {
            status: "COMPLETED",
            progress: 100,
            completedAt: new Date(),
            result: { discoveredCount, duplicateCount, total: results.length },
          },
        }).catch(() => {});
      }

      return { discoveredCount, duplicateCount, total: results.length };
    } catch (err: any) {
      logger.error(`[DiscoveryWorker] Job ${job.id} failed`, { error: err.message });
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

// 2. Website Audit Worker
const auditWorker = new Worker(
  QUEUE_NAMES.WEBSITE_AUDIT,
  async (job: Job) => {
    logger.info(`[AuditWorker] Processing job ${job.id}`, { data: job.data });
    const { leadId, url, jobRunId, allowLocalhost } = job.data;

    if (jobRunId) {
      await prisma.jobRun.update({
        where: { id: jobRunId },
        data: { status: "ACTIVE", startedAt: new Date() },
      });
    }

    try {
      const result = await runWebsiteAudit(leadId, url, !!allowLocalhost);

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

// 3. AI Analysis Worker
const aiWorker = new Worker(
  QUEUE_NAMES.AI_ANALYSIS,
  async (job: Job) => {
    logger.info(`[AiWorker] Processing job ${job.id}`, { data: job.data });
    const { leadId, jobRunId, forceReanalyze, language } = job.data;

    if (jobRunId) {
      await prisma.jobRun.update({
        where: { id: jobRunId },
        data: { status: "ACTIVE", startedAt: new Date() },
      });
    }

    try {
      const result = await analyzeLeadWithGemini(leadId, { forceReanalyze, language });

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

// Graceful shutdown
async function shutdown() {
  logger.info("Stopping all background workers...");
  await Promise.all([discoveryWorker.close(), auditWorker.close(), aiWorker.close()]);
  await prisma.$disconnect();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
