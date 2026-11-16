import prisma from '../src/lib/db/prisma';

async function main() {
  const mockOpps = await prisma.opportunity.findMany({
    where: {
      OR: [
        { projectListing: { sourcePlatform: { startsWith: 'mock' } } },
        { projectListing: { sourcePlatform: { contains: 'mock' } } },
        { title: { contains: 'mock', mode: 'insensitive' } },
        { title: { contains: 'High-Volume Software Request' } },
      ],
    },
    select: { id: true, title: true, projectListing: { select: { sourcePlatform: true } } },
  });

  const mockListings = await prisma.discoveredListing.findMany({
    where: {
      OR: [
        { sourceKey: { startsWith: 'mock' } },
        { originalTitle: { contains: 'High-Volume Software Request' } },
      ],
    },
    select: { id: true, sourceKey: true },
  });

  const mockConfigs = await prisma.sourceMonitoringConfig.findMany({
    where: {
      sourceKey: { startsWith: 'mock' },
    },
    select: { id: true, sourceKey: true },
  });

  console.log({
    mockOppsCount: mockOpps.length,
    mockListingsCount: mockListings.length,
    mockConfigsCount: mockConfigs.length,
    mockConfigs: mockConfigs.map(c => c.sourceKey),
  });
}

main().finally(() => prisma.$disconnect());
