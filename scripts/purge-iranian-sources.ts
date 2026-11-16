import prisma from "../src/lib/db/prisma";

async function main() {
  console.log("=== Removing Iranian Sources & Opportunities from Database ===");

  const iranianSources = [
    "divar-projects",
    "karlancer-telegram",
    "ponisha-telegram",
  ];

  // 1. Find all opportunity IDs linked to Iranian sources
  const oppsToDelete = await prisma.opportunity.findMany({
    where: {
      projectListing: {
        sourcePlatform: { in: iranianSources },
      },
    },
    select: { id: true, title: true },
  });

  const oppIds = oppsToDelete.map((o) => o.id);
  console.log(`Found ${oppIds.length} opportunities from Iranian sources to delete.`);

  // 2. Delete the opportunities (cascading deletes ProjectListingDetails, Contact, Activity, etc.)
  if (oppIds.length > 0) {
    const deletedOpps = await prisma.opportunity.deleteMany({
      where: {
        id: { in: oppIds },
      },
    });
    console.log(`Deleted ${deletedOpps.count} opportunities.`);
  }

  // 3. Delete any remaining DiscoveredListings from Iranian sources
  const deletedListings = await prisma.discoveredListing.deleteMany({
    where: {
      sourceKey: { in: iranianSources },
    },
  });
  console.log(`Deleted ${deletedListings.count} discovered listings from Iranian sources.`);

  // 4. Delete SourceMonitoringConfig for Iranian sources
  const deletedConfigs = await prisma.sourceMonitoringConfig.deleteMany({
    where: {
      sourceKey: { in: iranianSources },
    },
  });
  console.log(`Deleted ${deletedConfigs.count} source monitoring configs.`);

  // 5. Verification summary
  const totalRemainingOpps = await prisma.opportunity.count();
  const totalRemainingListings = await prisma.discoveredListing.count();
  const remainingSources = await prisma.sourceMonitoringConfig.findMany({
    select: { sourceKey: true, sourceName: true, enabled: true },
  });

  console.log("\n=== Current Database Status ===");
  console.log(`Total Remaining Opportunities: ${totalRemainingOpps}`);
  console.log(`Total Remaining Discovered Listings: ${totalRemainingListings}`);
  console.log(`Active Sources (${remainingSources.length}):`);
  for (const s of remainingSources) {
    console.log(`  - [${s.sourceKey}] ${s.sourceName} (enabled: ${s.enabled})`);
  }
}

main().finally(() => prisma.$disconnect());
