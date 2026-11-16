import prisma from "@/lib/db/prisma";
import { getRedisClient } from "@/lib/redis/client";
import { queues } from "@/lib/queue/bullmq";

async function main() {
  console.log("================================================================================");
  console.log("  PURGING DATABASE & CLEARING QUEUES FOR FRESH LIVE RUN");
  console.log("================================================================================\n");

  // 1. Drain BullMQ queues in Redis
  console.log("[1/5] Draining BullMQ Redis Queues...");
  for (const [name, queue] of Object.entries(queues)) {
    try {
      await queue.drain();
      await queue.clean(0, 1000, "completed");
      await queue.clean(0, 1000, "failed");
      await queue.clean(0, 1000, "active");
      await queue.clean(0, 1000, "wait");
      console.log(`  ✔ Drained queue: ${name}`);
    } catch (err: any) {
      console.warn(`  ⚠ Warning draining queue ${name}: ${err.message}`);
    }
  }

  // 2. Delete Engine B records
  console.log("\n[2/5] Deleting Engine B (Project Discovery & Monitoring) records...");
  const delCheckRuns = await prisma.sourceCheckRun.deleteMany({});
  console.log(`  ✔ Deleted SourceCheckRun: ${delCheckRuns.count}`);

  const delDailyReports = await prisma.dailyReport.deleteMany({});
  console.log(`  ✔ Deleted DailyReport: ${delDailyReports.count}`);

  const delEvents = await prisma.monitoringEvent.deleteMany({});
  console.log(`  ✔ Deleted MonitoringEvent: ${delEvents.count}`);

  const delListings = await prisma.discoveredListing.deleteMany({});
  console.log(`  ✔ Deleted DiscoveredListing: ${delListings.count}`);

  const delOpps = await prisma.opportunity.deleteMany({});
  console.log(`  ✔ Deleted Opportunity (and cascades): ${delOpps.count}`);

  // 3. Delete Engine A (Local Business Leads & Campaigns) records
  console.log("\n[3/5] Deleting Engine A (Business Leads & Campaigns) records...");
  const delLeads = await prisma.lead.deleteMany({});
  console.log(`  ✔ Deleted Lead (and cascades): ${delLeads.count}`);

  const delCampaigns = await prisma.campaign.deleteMany({});
  console.log(`  ✔ Deleted Campaign (and cascades): ${delCampaigns.count}`);

  const delJobRuns = await prisma.jobRun.deleteMany({});
  console.log(`  ✔ Deleted JobRun: ${delJobRuns.count}`);

  // 4. Purge mock sources and reset real sources in SourceMonitoringConfig
  console.log("\n[4/5] Cleaning SourceMonitoringConfig and Mock Data...");
  const delMockConfigs = await prisma.sourceMonitoringConfig.deleteMany({
    where: {
      sourceKey: { in: ["mock-source-alpha", "mock-source-beta"] },
    },
  });
  console.log(`  ✔ Deleted mock source configs: ${delMockConfigs.count}`);

  await prisma.sourceMonitoringConfig.updateMany({
    where: { sourceKey: "mock-project-source" },
    data: { enabled: false },
  });
  console.log(`  ✔ Disabled mock-project-source`);

  const realSources = [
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

  for (const sourceKey of realSources) {
    await prisma.sourceMonitoringConfig.updateMany({
      where: { sourceKey },
      data: {
        circuitBreakerOpen: false,
        consecutiveFailures: 0,
        backoffUntil: null,
        lastCheckAt: null,
        lastSuccessAt: null,
        lastFailureAt: null,
        cursor: null,
        healthStatus: "HEALTHY",
        enabled: true,
      },
    });
  }
  console.log(`  ✔ Reset and enabled 10 real sources in SourceMonitoringConfig`);

  // 5. Verification
  console.log("\n[5/5] Verifying Clean Database State...");
  const oppCount = await prisma.opportunity.count();
  const listingCount = await prisma.discoveredListing.count();
  const leadCount = await prisma.lead.count();
  const campaignCount = await prisma.campaign.count();
  const userCount = await prisma.user.count();

  console.log(`  - Remaining Opportunities: ${oppCount}`);
  console.log(`  - Remaining DiscoveredListings: ${listingCount}`);
  console.log(`  - Remaining Leads: ${leadCount}`);
  console.log(`  - Remaining Campaigns: ${campaignCount}`);
  console.log(`  - Preserved Admin Users: ${userCount}`);

  console.log("\n================================================================================");
  console.log("  DATABASE SUCCESSFULLY PURGED & READY FOR FRESH WORLDWIDE RUN");
  console.log("================================================================================");
}

main()
  .catch((e) => {
    console.error("Purge failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    const redis = getRedisClient();
    await redis.quit();
  });

