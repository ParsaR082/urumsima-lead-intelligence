import prisma from "../src/lib/db/prisma";
import { evaluateChannelEligibility } from "../src/modules/compliance/german-outreach-rules";

async function hardenPilotRecords() {
  console.log("=========================================================================");
  console.log("   HARDENING 35 GERMANY PILOT RECORDS IN POSTGRESQL (COMPLIANCE & CRM)");
  console.log("=========================================================================\n");

  const germanyCampaign = await prisma.campaign.findFirst({
    where: { name: { contains: "GERMANY_PILOT" } },
  });

  if (!germanyCampaign) {
    console.error("Germany pilot campaign not found!");
    process.exit(1);
  }

  const links = await prisma.campaignOpportunity.findMany({
    where: { campaignId: germanyCampaign.id },
    include: {
      opportunity: {
        include: {
          businessLead: true,
          sources: true,
        },
      },
    },
    orderBy: { opportunity: { createdAt: "asc" } },
  });

  console.log(`Processing ${links.length} opportunities...`);

  let updatedCount = 0;
  const summary: Record<string, number> = {
    VERIFIED: 0,
    NEEDS_REVIEW: 0,
    LOW_CONFIDENCE: 0,
    REJECTED: 0,
  };

  for (const link of links) {
    const opp = link.opportunity;
    const b = opp.businessLead!;

    const compliance = evaluateChannelEligibility({
      countryCode: opp.countryCode,
      countryName: opp.countryName,
      city: opp.city,
      title: opp.title,
      address: opp.address,
      latitude: opp.latitude,
      longitude: opp.longitude,
      postalCode: opp.address ? opp.address.match(/\b\d{5}\b/)?.[0] || null : null,
      businessLead: {
        phone: b.phone,
        email: b.email,
        instagramUrl: b.instagramUrl,
        officialWebsiteUrl: b.officialWebsiteUrl,
      },
    });

    summary[compliance.qualityState] = (summary[compliance.qualityState] || 0) + 1;

    let targetStatus: any = opp.status;
    let targetPriority: any = opp.priority;
    let targetScore = opp.scoreOverall || 50;
    let targetConfidence = opp.scoreConfidence || 0.5;

    if (compliance.qualityState === "REJECTED") {
      targetStatus = "ARCHIVED";
      targetPriority = "LOW";
      targetScore = Math.min(30, targetScore);
    } else if (compliance.qualityState === "LOW_CONFIDENCE") {
      // LOW_CONFIDENCE cannot be HIGH_PRIORITY
      targetPriority = "LOW";
      targetScore = Math.min(35, targetScore);
      targetConfidence = Math.min(0.4, targetConfidence);
      if (targetStatus === "HIGH_PRIORITY") targetStatus = "NEW";
    } else if (compliance.qualityState === "NEEDS_REVIEW") {
      targetStatus = "NEEDS_REVIEW";
      if (targetPriority === "HIGH") targetPriority = "MEDIUM";
    } else if (compliance.qualityState === "VERIFIED") {
      // Verified businesses keep appropriate score & priority
      if (compliance.isEnterpriseChain) {
        targetScore = Math.max(45, targetScore - 20); // Enterprise chain penalty
        targetPriority = "MEDIUM";
      }
    }

    const tags = [
      `QUALITY:${compliance.qualityState}`,
      `ELIGIBILITY:EMAIL:${compliance.decisions.email.state}`,
      `ELIGIBILITY:PHONE:${compliance.decisions.telephone.state}`,
      `ELIGIBILITY:POSTAL:${compliance.decisions.postal.state}`,
      `RULE:EMAIL:${compliance.decisions.email.applicableLegalRule}`,
      `RULE:PHONE:${compliance.decisions.telephone.applicableLegalRule}`,
      `RULE:POSTAL:${compliance.decisions.postal.applicableLegalRule}`,
      `GEO_VALIDATION:${compliance.geoValidation.status}`,
    ];

    if (compliance.qualityState === "REJECTED") {
      tags.push("EXCLUDE_FROM_GERMAN_SALES");
    }

    // Update in DB
    await prisma.opportunity.update({
      where: { id: opp.id },
      data: {
        status: targetStatus,
        priority: targetPriority,
        scoreOverall: targetScore,
        scoreConfidence: targetConfidence,
        tags,
        doNotContactReason: compliance.qualityState === "REJECTED" ? "Excluded: Geographic scope mismatch with target Germany pilot" : null,
      },
    });

    // Also update BusinessLeadDetails explanation
    await prisma.businessLeadDetails.update({
      where: { id: b.id },
      data: {
        websiteStatusExplanation: compliance.overallSummary,
        opportunityScore: targetScore,
      },
    });

    updatedCount++;
    console.log(
      `[${compliance.qualityState.padEnd(14)}] ${opp.title.slice(0, 32).padEnd(34)} | Score: ${String(targetScore).padStart(2)} | Status: ${targetStatus.padEnd(12)} | Priority: ${targetPriority}`
    );
  }

  console.log("\n--- HARDENING SUMMARY ---");
  console.log(`Total Opportunities Updated in DB: ${updatedCount}`);
  console.log("Quality States:", summary);
}

hardenPilotRecords().then(() => process.exit(0)).catch((err) => {
  console.error(err);
  process.exit(1);
});

