import { runWebsiteAudit } from "../src/modules/website-analysis/audit-service.js";
import prisma from "../src/lib/db/prisma.js";

async function main() {
  const lead = await prisma.lead.findFirst({
    where: { name: { contains: "Titanic" } }
  });

  if (!lead) {
    console.log("No Titanic lead found.");
    return;
  }

  console.log(`⚡ Testing Playwright Live Website Audit on: ${lead.name} (${lead.websiteUrl})`);
  const result = await runWebsiteAudit(lead.id, lead.websiteUrl!);
  console.log("\n✔ Audit completed successfully!");
  console.log("Status:", result.httpStatus);
  console.log("Title:", result.pageTitle);
  console.log("Response Time:", result.responseTimeMs, "ms");

  const updatedLead = await prisma.lead.findUnique({
    where: { id: lead.id },
    include: { contacts: true, audits: { take: 1, orderBy: { completedAt: "desc" } } }
  });

  console.log("\n✔ Extracted Social & Contact Data in Database:");
  console.log("- Instagram:", updatedLead?.instagramUrl || "None");
  console.log("- Facebook:", updatedLead?.facebookUrl || "None");
  console.log("- WhatsApp:", updatedLead?.whatsappPhone || "None");
  console.log("- Phone:", updatedLead?.phone || "None");
  console.log("- Email:", updatedLead?.email || "None");
  console.log("- Opportunity Score:", updatedLead?.opportunityScore);
  console.log("- Quality Score:", updatedLead?.websiteQualityScore);
  console.log("- Contacts records in DB:", updatedLead?.contacts);

  await prisma.$disconnect();
}

main().catch((err) => {
  console.error("Audit error:", err);
  process.exit(1);
});

