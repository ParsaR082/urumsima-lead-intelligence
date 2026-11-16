import prisma from '../src/lib/db/prisma';

async function main() {
  const pending = await prisma.opportunityNotification.findMany({
    where: { status: 'PENDING' },
    include: {
      opportunity: {
        include: {
          projectListing: true,
        },
      },
    },
  });

  for (const p of pending) {
    console.log(`Pending: id=${p.id}, channel=${p.channel}, oppId=${p.opportunityId}, source=${p.opportunity?.projectListing?.sourcePlatform}, title=${p.opportunity?.title}`);
  }
}

main().finally(() => prisma.$disconnect());
