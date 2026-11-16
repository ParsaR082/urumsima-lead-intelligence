import prisma from '../src/lib/db/prisma';

async function main() {
  const pendingFreelancer = await prisma.opportunityNotification.findMany({
    where: {
      channel: 'WHATSAPP',
      status: 'PENDING',
      opportunity: {
        OR: [
          { projectListing: { sourcePlatform: 'freelancer-projects' } },
          { projectListing: { originalUrl: { contains: 'freelancer.com' } } },
          { projectListing: { originalUrl: { contains: 'fiverr.com' } } },
        ],
      },
    },
  });

  console.log(`Found ${pendingFreelancer.length} pending Freelancer/Fiverr WhatsApp notifications to mark as SKIPPED.`);

  for (const n of pendingFreelancer) {
    await prisma.opportunityNotification.update({
      where: { id: n.id },
      data: {
        status: 'SKIPPED',
        lastError: 'FILTERED_FREELANCER_FIVERR',
      },
    });
    console.log(`Updated notification ${n.id} to SKIPPED.`);
  }
}

main().finally(() => prisma.$disconnect());

