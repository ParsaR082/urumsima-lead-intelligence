import { Queue, QueueEvents, Job } from "bullmq";
import { getRedisClient } from "@/lib/redis/client";
import prisma from "@/lib/db/prisma";
import logger from "@/lib/logger";

const connection = getRedisClient();

export const QUEUE_NAMES = {
  DISCOVERY: "discovery",
  WEBSITE_AUDIT: "website-audit",
  AI_ANALYSIS: "ai-analysis",
  MAINTENANCE: "maintenance",
} as const;

export type QueueName = (typeof QUEUE_NAMES)[keyof typeof QUEUE_NAMES];

// Queues
export const discoveryQueue = new Queue(QUEUE_NAMES.DISCOVERY, { connection });
export const websiteAuditQueue = new Queue(QUEUE_NAMES.WEBSITE_AUDIT, { connection });
export const aiAnalysisQueue = new Queue(QUEUE_NAMES.AI_ANALYSIS, { connection });
export const maintenanceQueue = new Queue(QUEUE_NAMES.MAINTENANCE, { connection });

export const queues: Record<QueueName, Queue> = {
  [QUEUE_NAMES.DISCOVERY]: discoveryQueue,
  [QUEUE_NAMES.WEBSITE_AUDIT]: websiteAuditQueue,
  [QUEUE_NAMES.AI_ANALYSIS]: aiAnalysisQueue,
  [QUEUE_NAMES.MAINTENANCE]: maintenanceQueue,
};

export interface EnqueueJobOptions {
  jobType: string;
  payload: Record<string, any>;
  priority?: number;
  delay?: number;
}

export async function addJobToQueue(
  queueName: QueueName,
  options: EnqueueJobOptions
) {
  const queue = queues[queueName];
  if (!queue) {
    throw new Error(`Queue ${queueName} not found`);
  }

  // Create JobRun in database for tracking
  const jobRun = await prisma.jobRun.create({
    data: {
      queueName,
      jobType: options.jobType,
      status: "WAITING",
      payload: options.payload,
    },
  });

  try {
    const job = await queue.add(
      options.jobType,
      { ...options.payload, jobRunId: jobRun.id },
      {
        priority: options.priority,
        delay: options.delay,
        attempts: 3,
        backoff: {
          type: "exponential",
          delay: 2000,
        },
        removeOnComplete: { count: 1000 },
        removeOnFail: { count: 1000 },
      }
    );

    // Update JobRun with external queue ID
    await prisma.jobRun.update({
      where: { id: jobRun.id },
      data: { externalQueueJobId: job.id },
    });

    logger.info(`Job enqueued to ${queueName}`, {
      jobRunId: jobRun.id,
      jobId: job.id,
      jobType: options.jobType,
    });

    return { jobRunId: jobRun.id, queueJobId: job.id };
  } catch (err: any) {
    await prisma.jobRun.update({
      where: { id: jobRun.id },
      data: {
        status: "FAILED",
        errorMessage: err.message,
      },
    });
    logger.error(`Failed to enqueue job to ${queueName}`, { error: err.message });
    throw err;
  }
}

