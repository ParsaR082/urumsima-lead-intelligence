import prisma from "../src/lib/db/prisma.js";

function mapLegacyWebsiteStatus(status: string | null): any {
  if (!status) return "NOT_RESEARCHED";
  switch (status) {
    case "NO_WEBSITE_FOUND":
      return "NO_WEBSITE_FOUND_IN_PROVIDER_DATA";
    case "REACHABLE":
      return "WEBSITE_CONFIRMED_EXISTS";
    case "CONFIRMED_UNAVAILABLE":
      return "WEBSITE_CONFIRMED_UNAVAILABLE";
    case "UNREACHABLE":
      return "WEBSITE_BLOCKED_OR_INACCESSIBLE";
    default:
      return "NOT_RESEARCHED";
  }
}

async function main() {
  console.log("⚡ Starting legacy Lead -> Opportunity reconciliation...");
  const leads = await prisma.lead.findMany({
    include: {
      industry: true,
      websites: true,
      audits: true,
      analyses: true,
      contacts: true,
      outreachDrafts: true,
      activities: true,
      sources: { include: { provider: true } },
    },
  });

  console.log(`Found ${leads.length} legacy lead(s) to reconcile into V2 Opportunities.`);

  let createdCount = 0;
  for (const lead of leads) {
    // Check if an opportunity already exists for this lead
    const existingOpp = await prisma.opportunity.findFirst({
      where: {
        businessLead: {
          is: {
            normalizedName: lead.normalizedName,
          },
        },
      },
    });

    if (existingOpp) {
      console.log(`- Lead "${lead.name}" already reconciled as Opportunity: ${existingOpp.id}`);
      continue;
    }

    // Create Opportunity and BusinessLeadDetails
    const opp = await prisma.opportunity.create({
      data: {
        type: "BUSINESS_LEAD",
        title: lead.name,
        summary: lead.description || `${lead.name} در ${lead.city}، ${lead.countryName}`,
        status: (lead.leadStatus as any) || "NEW",
        priority: lead.leadStatus === "HIGH_PRIORITY" ? "HIGH" : "MEDIUM",
        countryCode: lead.countryCode,
        countryName: lead.countryName,
        region: lead.region,
        city: lead.city,
        address: lead.address,
        latitude: lead.latitude,
        longitude: lead.longitude,
        scoreOverall: lead.opportunityScore,
        scoreExplanation: lead.scoreExplanation,
        isDoNotContact: lead.isDoNotContact,
        firstSeenAt: lead.createdAt,
        lastSeenAt: lead.lastDiscoveredAt || lead.updatedAt,
        createdAt: lead.createdAt,
        updatedAt: lead.updatedAt,
        businessLead: {
          create: {
            legalName: lead.name,
            tradingName: lead.name,
            normalizedName: lead.normalizedName,
            industryKey: lead.industry?.key || "all_industries",
            categoryLabels: lead.industry ? [lead.industry.name] : [],
            officialWebsiteUrl: lead.websiteUrl,
            normalizedDomain: lead.normalizedDomain,
            websiteStatus: mapLegacyWebsiteStatus(lead.websiteStatus),
            phone: lead.phone,
            email: lead.email,
            instagramUrl: lead.instagramUrl,
            facebookUrl: lead.facebookUrl,
            whatsappPhone: lead.whatsappPhone,
            linkedinUrl: lead.linkedinCompanyUrl,
            websiteQualityScore: lead.websiteQualityScore,
            businessPotentialScore: lead.businessPotentialScore,
            serviceFitScore: lead.serviceFitScore,
            opportunityScore: lead.opportunityScore,
            lastAuditedAt: lead.lastAuditedAt,
          },
        },
      },
    });

    // Link sub-records
    if (lead.websites.length > 0) {
      await prisma.website.updateMany({
        where: { leadId: lead.id },
        data: { opportunityId: opp.id },
      });
    }

    if (lead.audits.length > 0) {
      await prisma.websiteAudit.updateMany({
        where: { leadId: lead.id },
        data: { opportunityId: opp.id },
      });
    }

    if (lead.analyses.length > 0) {
      await prisma.leadAnalysis.updateMany({
        where: { leadId: lead.id },
        data: { opportunityId: opp.id },
      });
    }

    if (lead.contacts.length > 0) {
      await prisma.contact.updateMany({
        where: { leadId: lead.id },
        data: { opportunityId: opp.id },
      });
    }

    if (lead.outreachDrafts.length > 0) {
      await prisma.outreachDraft.updateMany({
        where: { leadId: lead.id },
        data: { opportunityId: opp.id },
      });
    }

    if (lead.activities.length > 0) {
      await prisma.activity.updateMany({
        where: { leadId: lead.id },
        data: { opportunityId: opp.id },
      });
    }

    createdCount++;
    console.log(`✔ Reconciled "${lead.name}" -> Opportunity ID: ${opp.id}`);
  }

  console.log(`\nReconciliation completed. Reconciled ${createdCount} lead(s) into V2 Opportunities.`);
  await prisma.$disconnect();
}

main().catch((err) => {
  console.error("Reconciliation error:", err);
  process.exit(1);
});
