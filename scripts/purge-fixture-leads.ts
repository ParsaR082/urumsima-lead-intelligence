import prisma from "../src/lib/db/prisma.js";

async function main() {
  console.log("Purging all mock/fixture test leads from database...");
  const deleteResult = await prisma.lead.deleteMany({});
  console.log(`Successfully deleted ${deleteResult.count} old test/fixture leads.`);

  // Also clean up old completed campaigns that were run with fixture
  const campaignDeleteResult = await prisma.campaign.deleteMany({});
  console.log(`Cleaned up ${campaignDeleteResult.count} old test campaigns.`);

  await prisma.$disconnect();
}
main().catch((err) => {
  console.error(err);
  process.exit(1);
});

