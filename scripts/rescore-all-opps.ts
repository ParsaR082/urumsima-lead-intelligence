import prisma from "@/lib/db/prisma";
import { projectIntelligenceClassifier } from "@/modules/project-discovery/classification/classifier";
import { projectScoringEngine } from "@/modules/project-discovery/scoring/scoring-engine";
import { contactExtractor } from "@/modules/project-discovery/contact-extraction/contact-extractor";

async function main() {
  console.log("Re-scoring all opportunities in DB with Direct Contact extraction and platform penalties...");

  const opps = await prisma.opportunity.findMany({
    include: {
      projectListing: true,
      discoveredListings: true,
    },
  });

  let reclassifiedCount = 0;
  let archivedCount = 0;
  let qualifiedCount = 0;
  let directContactCount = 0;

  for (const opp of opps) {
    const rawListing = opp.discoveredListings[0];
    const listingDetails = opp.projectListing;

    const raw: any = {
      sourceKey: listingDetails?.sourcePlatform || "unknown",
      externalId: listingDetails?.externalListingId || opp.id,
      originalTitle: opp.title,
      originalDescription: listingDetails?.fullDescription || opp.summary || "",
      originalUrl: listingDetails?.originalUrl || "https://urumsima.local",
      publishedAt: listingDetails?.postedDate || opp.firstSeenAt,
      budgetRaw: listingDetails?.budgetMin ? `${listingDetails.budgetMin}` : undefined,
    };

    const normalized: any = {
      sourceKey: raw.sourceKey,
      externalId: raw.externalId,
      originalUrl: raw.originalUrl,
      originalTitle: raw.originalTitle,
      originalDescription: raw.originalDescription,
      originalLanguage: "en",
      countryCode: opp.countryCode || "GLOBAL",
      countryName: opp.countryName || "Worldwide",
      city: opp.city,
      budgetType: listingDetails?.budgetType || "NOT_DISCLOSED",
      budgetMin: listingDetails?.budgetMin,
      budgetMax: listingDetails?.budgetMax,
      budgetCurrency: listingDetails?.currency || "EUR",
      publishedAt: raw.publishedAt,
      requiredSkills: (listingDetails?.requiredSkills as string[]) || [],
      isEmploymentSignal: listingDetails?.isEmploymentSignal || opp.type === "EMPLOYMENT_SIGNAL",
    };

    // Extract direct contacts
    const contactResult = contactExtractor.extract(raw, normalized);
    if (contactResult.hasDirectContact) directContactCount++;

    // Save individual contacts to Contact table
    for (const c of contactResult.contacts) {
      const exists = await prisma.contact.findFirst({
        where: { opportunityId: opp.id, type: c.type, value: c.value },
      });
      if (!exists) {
        await prisma.contact.create({
          data: {
            opportunityId: opp.id,
            type: c.type,
            value: c.value,
            sourceUrl: c.sourceUrl,
            sourceProvider: c.sourceProvider,
            verificationStatus: c.verificationStatus,
            isPublicBusinessContact: true,
          },
        }).catch(() => {});
      }
    }

    const classification = await projectIntelligenceClassifier.classify(raw, normalized);
    const score = projectScoringEngine.calculateScore({
      normalized,
      classification,
      hasDirectContact: contactResult.hasDirectContact,
      directContactScore: contactResult.directContactScore,
    });

    const status = score.status;

    const updateData: any = {
      titleFa: classification.titleFa,
      summaryFa: classification.summaryFa,
      status: status as any,
      priority: score.priority as any,
      scoreOverall: score.overallScore,
      scoreExplanation: score.explanation,
      hasDirectContact: contactResult.hasDirectContact,
      directContactScore: contactResult.directContactScore,
      primaryContactMethod: contactResult.primaryContact?.type,
      primaryContactValue: contactResult.primaryContact?.value,
      primaryContactUrl: contactResult.primaryContact?.sourceUrl,
      primaryContactVerificationStatus: contactResult.primaryContact?.verificationStatus || "UNVERIFIED",
    };

    if (listingDetails) {
      updateData.projectListing = {
        update: {
          intentType: classification.intent,
          technologies: classification.technologies,
          urgency: classification.urgency,
          skillsFitScore: score.skillsFitScore,
          budgetFitScore: score.budgetFitScore,
          clientCredibilityScore: score.clientCredibilityScore,
          feasibilityScore: score.feasibilityScore,
          commercialAttractivenessScore: score.commercialAttractivenessScore,
          freshnessScore: score.freshnessScore,
          hasDirectContact: contactResult.hasDirectContact,
          directContactScore: contactResult.directContactScore,
        },
      };
    }

    await prisma.opportunity.update({
      where: { id: opp.id },
      data: updateData,
    });

    reclassifiedCount++;
    if (status === "ARCHIVED") archivedCount++;
    else qualifiedCount++;
  }

  console.log(`Re-scored ${reclassifiedCount} opportunities:`);
  console.log(`- Qualified / Active: ${qualifiedCount}`);
  console.log(`- Opportunities with Direct Contact: ${directContactCount}`);
  console.log(`- Archived (Suppressed): ${archivedCount}`);
}

main().catch(console.error).finally(() => prisma.$disconnect());

