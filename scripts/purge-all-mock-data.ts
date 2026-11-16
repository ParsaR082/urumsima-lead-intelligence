import prisma from '../src/lib/db/prisma';

async function main() {
  console.log("=== Purging All Mock Data from Database ===");

  // 1. Delete all mock opportunities
  const mockOpps = await prisma.opportunity.findMany({
    where: {
      OR: [
        { projectListing: { sourcePlatform: { startsWith: 'mock' } } },
        { projectListing: { sourcePlatform: { contains: 'mock' } } },
        { title: { contains: 'mock', mode: 'insensitive' } },
        { title: { contains: 'High-Volume Software Request' } },
      ],
    },
    select: { id: true },
  });

  console.log(`Found ${mockOpps.length} mock opportunities to delete.`);

  if (mockOpps.length > 0) {
    const oppIds = mockOpps.map(o => o.id);
    // Delete in chunks to avoid query param limit
    const CHUNK_SIZE = 500;
    let deletedCount = 0;
    for (let i = 0; i < oppIds.length; i += CHUNK_SIZE) {
      const chunk = oppIds.slice(i, i + CHUNK_SIZE);
      const res = await prisma.opportunity.deleteMany({
        where: { id: { in: chunk } },
      });
      deletedCount += res.count;
    }
    console.log(`Deleted ${deletedCount} mock opportunities (and cascaded children).`);
  }

  // 2. Delete all mock discovered listings
  const deletedListings = await prisma.discoveredListing.deleteMany({
    where: {
      OR: [
        { sourceKey: { startsWith: 'mock' } },
        { sourceKey: { contains: 'mock' } },
        { originalTitle: { contains: 'High-Volume Software Request' } },
        { originalTitle: { contains: 'mock', mode: 'insensitive' } },
        { externalId: { startsWith: 'bulk-' } },
        { externalId: { contains: 'mock' } },
      ],
    },
  });
  console.log(`Deleted ${deletedListings.count} mock discovered listings.`);

  // 3. Delete mock source configurations
  const deletedConfigs = await prisma.sourceMonitoringConfig.deleteMany({
    where: {
      OR: [
        { sourceKey: { startsWith: 'mock' } },
        { sourceKey: { contains: 'mock' } },
      ],
    },
  });
  console.log(`Deleted ${deletedConfigs.count} mock source configurations.`);

  // 4. Delete mock notifications
  const deletedNotifications = await prisma.opportunityNotification.deleteMany({
    where: {
      OR: [
        { idempotencyKey: { contains: 'mock' } },
      ],
    },
  });
  console.log(`Deleted ${deletedNotifications.count} mock notifications.`);

  // 5. Verification
  const remainingOpps = await prisma.opportunity.count();
  const remainingListings = await prisma.discoveredListing.count();
  const sourcesInDB = await prisma.sourceMonitoringConfig.findMany({
    select: { sourceKey: true, sourceName: true },
  });

  const oppsBySource = await prisma.opportunity.groupBy({
    by: ['title'],
    _count: true,
  });

  console.log("\n=== Clean Database Status ===");
  console.log(`Remaining Real Opportunities: ${remainingOpps}`);
  console.log(`Remaining Real Discovered Listings: ${remainingListings}`);
  console.log(`Remaining Sources Configured (${sourcesInDB.length}):`);
  for (const s of sourcesInDB) {
    console.log(`  - [${s.sourceKey}] ${s.sourceName}`);
  }
}

main().finally(() => prisma.$disconnect());

