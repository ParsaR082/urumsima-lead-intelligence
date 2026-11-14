import prisma from "../src/lib/db/prisma.js";

async function main() {
  const count = await prisma.lead.count();
  console.log(`[DB Check] Total Leads in Database: ${count}`);
  const leads = await prisma.lead.findMany({
    take: 5,
    select: {
      id: true,
      name: true,
      city: true,
      websiteUrl: true,
      instagramUrl: true,
      whatsappPhone: true,
      facebookUrl: true,
      sources: { select: { providerId: true } }
    }
  });
  console.log("[DB Check] Leads sample:", JSON.stringify(leads, null, 2));
  await prisma.$disconnect();
}
main().catch((err) => {
  console.error(err);
  process.exit(1);
});

