import prisma from "../src/lib/db/prisma";

async function main() {
  const oppCount = await prisma.opportunity.count();
  const leadCount = await prisma.lead.count();
  const bLeadCount = await prisma.businessLeadDetails.count();
  const prjCount = await prisma.projectListingDetails.count();
  const srcCount = await prisma.sourceRecord.count();
  const registryCount = await prisma.sourceRegistry.count();
  const users = await prisma.user.findMany({ select: { id: true, email: true, role: true } });

  console.log("Database Integrity Snapshot:");
  console.log(`- Opportunities:           ${oppCount}`);
  console.log(`- Legacy Leads:            ${leadCount} (Target: 31 preserved)`);
  console.log(`- Business Lead Details:   ${bLeadCount}`);
  console.log(`- Project Listing Details: ${prjCount}`);
  console.log(`- Source Records:          ${srcCount}`);
  console.log(`- Source Registry Entries: ${registryCount} (Target: 53)`);
  console.log(`- Users:                   ${JSON.stringify(users)}`);
}

main().finally(() => prisma.$disconnect());
