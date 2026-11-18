import prisma from "../src/lib/db/prisma";
import { projectIntelligenceClassifier } from "../src/modules/project-discovery/classification/classifier";
import { projectScoringEngine } from "../src/modules/project-discovery/scoring/scoring-engine";
import { contactExtractor } from "../src/modules/project-discovery/contact-extraction/contact-extractor";
import { generateMotorBExports } from "../src/scripts/export-motor-b";

async function main() {
  console.log("🔍 [Cleaner] Loading all opportunities from database...");

  const opps = await prisma.opportunity.findMany({
    where: {
      OR: [
        { type: "PROJECT_LISTING" },
        { projectListing: { isNot: null } },
      ],
    },
    include: {
      projectListing: true,
      contacts: true,
      discoveredListings: true,
    },
  });

  console.log(`📊 [Cleaner] Total project opportunities found: ${opps.length}`);

  let archivedCount = 0;
  let reclassifiedSelfPromo = 0;
  let directContactRemoved = 0;
  let validQualifiedCount = 0;
  let validWithDirectContact = 0;

  for (const opp of opps) {
    const pl = opp.projectListing;
    const rawListing = opp.discoveredListings[0];

    const raw = {
      sourceKey: pl?.sourcePlatform || "manual",
      externalId: pl?.externalListingId || opp.id,
      originalUrl: pl?.originalUrl || pl?.canonicalUrl || "https://urumsima.local",
      canonicalUrl: pl?.canonicalUrl || pl?.originalUrl,
      originalTitle: opp.title,
      originalDescription: pl?.fullDescription || opp.summary || "",
      originalLanguage: "en",
      countryCode: opp.countryCode || "GLOBAL",
      city: opp.city || undefined,
      publishedAt: pl?.postedDate || opp.firstSeenAt,
      rawMetadata: {},
    };

    const norm = {
      sourceKey: pl?.sourcePlatform || "manual",
      externalId: pl?.externalListingId || opp.id,
      originalUrl: raw.originalUrl,
      canonicalUrl: raw.canonicalUrl,
      originalTitle: opp.title,
      originalDescription: raw.originalDescription,
      originalLanguage: "en",
      countryCode: opp.countryCode || "GLOBAL",
      budgetType: pl?.budgetType || "NOT_DISCLOSED",
      budgetMin: pl?.budgetMin || undefined,
      budgetMax: pl?.budgetMax || undefined,
      budgetCurrency: pl?.currency || "EUR",
      clientDisplayName: pl?.clientDisplayName || undefined,
      clientVerified: pl?.clientVerified || false,
      publishedAt: raw.publishedAt,
      requiredSkills: (pl?.requiredSkills as string[]) || [],
      isEmploymentSignal: pl?.isEmploymentSignal || false,
      rawMetadata: {},
    };

    // Re-classify using latest strict classifier
    const classification = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
    const extractionResult = contactExtractor.extract(raw, norm);

    const isSelfPromo =
      classification.intent === "SELF_PROMOTION" ||
      !classification.isQualifiedProject;

    if (isSelfPromo) {
      reclassifiedSelfPromo++;
      archivedCount++;

      // Archive this self-promotion and wipe contact flags
      await prisma.opportunity.update({
        where: { id: opp.id },
        data: {
          status: "ARCHIVED",
          hasDirectContact: false,
          directContactScore: 0,
          primaryContactMethod: null,
          primaryContactValue: null,
          scoreOverall: 15,
          scoreExplanation: `Filtered: ${classification.reasoning}`,
          projectListing: pl
            ? {
                update: {
                  intentType: "SELF_PROMOTION",
                  hasDirectContact: false,
                  directContactScore: 0,
                },
              }
            : undefined,
        },
      });

      // Remove bogus contacts if any
      if (opp.contacts && opp.contacts.length > 0) {
        await prisma.contact.deleteMany({
          where: { opportunityId: opp.id },
        });
      }
    } else {
      // Valid candidate project!
      validQualifiedCount++;

      const validContacts = extractionResult.contacts;
      const hasValidDirect = extractionResult.hasDirectContact;

      if (hasValidDirect) {
        validWithDirectContact++;
      } else if (opp.hasDirectContact) {
        // Was previously marked as having direct contact (e.g. from google.com or subito.it), but now clean
        directContactRemoved++;
      }

      // Re-score with new clean contact extraction
      const score = projectScoringEngine.calculateScore({
        normalized: norm,
        classification,
        hasDirectContact: hasValidDirect,
        directContactScore: extractionResult.directContactScore,
      });

      // Update contacts in database
      await prisma.contact.deleteMany({
        where: { opportunityId: opp.id },
      });

      if (validContacts.length > 0) {
        for (const c of validContacts) {
          await prisma.contact.create({
            data: {
              opportunity: { connect: { id: opp.id } },
              type: c.type,
              value: c.value,
              verificationStatus: c.verificationStatus,
              sourceProvider: c.sourceProvider,
              sourceUrl: c.sourceUrl,
            },
          });
        }
      }

      await prisma.opportunity.update({
        where: { id: opp.id },
        data: {
          status: score.status as any,
          priority: score.priority as any,
          scoreOverall: score.overallScore,
          scoreExplanation: score.explanation,
          hasDirectContact: hasValidDirect,
          directContactScore: extractionResult.directContactScore,
          primaryContactMethod: extractionResult.primaryContact?.type || null,
          primaryContactValue: extractionResult.primaryContact?.value || null,
          projectListing: pl
            ? {
                update: {
                  intentType: classification.intent,
                  hasDirectContact: hasValidDirect,
                  directContactScore: extractionResult.directContactScore,
                },
              }
            : undefined,
        },
      });
    }
  }

  console.log("==========================================");
  console.log("✅ [Cleaner] Database remediation finished!");
  console.log(`- Total Opportunities: ${opps.length}`);
  console.log(`- Filtered / Archived Self-Promotions: ${reclassifiedSelfPromo}`);
  console.log(`- Direct Contacts Cleaned (Bogus removed): ${directContactRemoved}`);
  console.log(`- Real Qualified Buyer Projects: ${validQualifiedCount}`);
  console.log(`- Projects with Verified Direct Contact: ${validWithDirectContact}`);
  console.log("==========================================");

  // Re-generate fresh CSV exports
  console.log("📄 [Cleaner] Generating fresh CSV exports...");
  const exportResult = await generateMotorBExports();
  console.log(`✅ [Cleaner] CSV exports generated:`);
  console.log(`  - All listings: ${exportResult.allCount} rows -> ${exportResult.allFilePath}`);
  console.log(`  - Direct contact: ${exportResult.directCount} rows -> ${exportResult.directFilePath}`);
}

main()
  .catch((e) => {
    console.error("❌ [Cleaner] Error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
