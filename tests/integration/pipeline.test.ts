import { describe, it, expect, beforeAll, afterAll } from "vitest";
import prisma from "@/lib/db/prisma";
import { getRedisClient } from "@/lib/redis/client";
import { addJobToQueue, QUEUE_NAMES } from "@/lib/queue/bullmq";
import { getProvider } from "@/modules/discovery/providers";
import { processAndSaveDiscoveredLead } from "@/modules/lead-management/lead-service";

describe("Integration Pipeline Tests", () => {
  const testCampaignId = `test_camp_${Date.now()}`;
  let createdLeadId: string;

  beforeAll(async () => {
    // Ensure test campaign exists
    await prisma.campaign.create({
      data: {
        id: testCampaignId,
        name: "[TEST] Integration Pipeline Campaign",
        countryCode: "DE",
        countryName: "Germany",
        city: "Berlin",
        providerKeys: ["fixture"],
        maxResults: 10,
        status: "RUNNING",
      },
    });
  });

  afterAll(async () => {
    // Cleanup test records
    if (createdLeadId) {
      await prisma.lead.delete({ where: { id: createdLeadId } }).catch(() => {});
    }
    await prisma.campaign.delete({ where: { id: testCampaignId } }).catch(() => {});
  });

  it("connects to PostgreSQL and creates/reads records via Prisma", async () => {
    const rawCheck = await prisma.$queryRaw<any[]>`SELECT 1 as val;`;
    expect(rawCheck[0].val).toBe(1);
  });

  it("connects to Redis and can send PING", async () => {
    const redis = getRedisClient();
    const pong = await redis.ping();
    expect(pong).toBe("PONG");
  });

  it("enqueues jobs to BullMQ and records JobRun in database", async () => {
    const enqueued = await addJobToQueue(QUEUE_NAMES.DISCOVERY, {
      jobType: "test-discovery-job",
      payload: { campaignId: testCampaignId, test: true },
    });

    expect(enqueued.jobRunId).toBeDefined();
    expect(enqueued.queueJobId).toBeDefined();

    const jobRun = await prisma.jobRun.findUnique({
      where: { id: enqueued.jobRunId },
    });
    expect(jobRun).toBeDefined();
    expect(jobRun?.queueName).toBe("discovery");
  });

  it("discovers, normalizes, and saves leads with source provenance", async () => {
    const fixtureProvider = getProvider("fixture");
    expect(fixtureProvider).toBeDefined();

    const results = await fixtureProvider!.search({
      countryCode: "DE",
      countryName: "Germany",
      city: "Berlin",
      industryKey: "clothing_shoes",
      keywords: ["shoes"],
      languages: ["de"],
      maxResults: 2,
    });

    expect(results.length).toBeGreaterThan(0);
    const firstResult = results[0];

    const saveRes = await processAndSaveDiscoveredLead(firstResult, testCampaignId);
    expect(saveRes.isNew).toBe(true);
    createdLeadId = saveRes.leadId;

    const savedLead = await prisma.lead.findUnique({
      where: { id: createdLeadId },
      include: {
        sources: { include: { provider: true } },
        campaigns: true,
      },
    });

    expect(savedLead).toBeDefined();
    expect(savedLead?.name).toBe(firstResult.name);
    expect(savedLead?.sources.length).toBeGreaterThan(0);
    expect(savedLead?.sources[0].provider.key).toBe("fixture");
    expect(savedLead?.opportunityScore).toBeGreaterThanOrEqual(10);
  });

  it("handles duplicate detection conservatively", async () => {
    const fixtureProvider = getProvider("fixture");
    const results = await fixtureProvider!.search({
      countryCode: "DE",
      countryName: "Germany",
      city: "Berlin",
      industryKey: "clothing_shoes",
      keywords: ["shoes"],
      languages: ["de"],
      maxResults: 1,
    });

    const duplicateRes = await processAndSaveDiscoveredLead(results[0], testCampaignId);
    expect(duplicateRes.isNew).toBe(false);
    expect(duplicateRes.isDuplicate).toBe(true);
  });
});

