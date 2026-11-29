import prisma from "../src/lib/db/prisma";
import { projectIntelligenceClassifier } from "../src/modules/project-discovery/classification/classifier";
import { contactExtractor } from "../src/modules/project-discovery/contact-extraction/contact-extractor";
import { projectProposalEngine } from "../src/modules/project-discovery/outreach/project-proposal-engine";
import { notificationService } from "../src/modules/project-discovery/notifications/notification-service";
import { generateMotorBExports } from "../src/scripts/export-motor-b";

async function main() {
  console.log("🚀 [ProposalRunner] Loading active direct-contact opportunities...");

  const opps = await prisma.opportunity.findMany({
    where: {
      hasDirectContact: true,
      status: { not: "ARCHIVED" },
    },
    include: {
      projectListing: true,
      contacts: true,
      discoveredListings: true,
    },
  });

  console.log(`Found ${opps.length} candidate direct-contact opportunities.`);

  let purgedCount = 0;
  let qualifiedCount = 0;
  const qualifiedOpps: any[] = [];

  for (const opp of opps) {
    const pl = opp.projectListing;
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

    const classification = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
    const extraction = contactExtractor.extract(raw, norm);

    const isDisqualified =
      classification.intent === "SELF_PROMOTION" ||
      classification.intent === "GENERAL_DISCUSSION" ||
      classification.intent === "PERMANENT_EMPLOYMENT_VACANCY" ||
      !classification.isQualifiedProject ||
      !extraction.hasDirectContact;

    if (isDisqualified) {
      purgedCount++;
      console.log(`❌ Archiving disqualified listing: [${opp.id}] "${opp.title.slice(0, 45)}" (${classification.intent})`);
      await prisma.opportunity.update({
        where: { id: opp.id },
        data: {
          status: "ARCHIVED",
          hasDirectContact: false,
          directContactScore: 0,
          primaryContactMethod: null,
          primaryContactValue: null,
          scoreOverall: 15,
          scoreExplanation: `Purged: ${classification.reasoning || "Disqualified"}`,
          projectListing: pl
            ? {
                update: {
                  intentType: classification.intent,
                  hasDirectContact: false,
                  directContactScore: 0,
                },
              }
            : undefined,
        },
      });
      await prisma.contact.deleteMany({ where: { opportunityId: opp.id } });
    } else {
      qualifiedCount++;
      qualifiedOpps.push(opp);

      // Update contacts cleanly
      await prisma.contact.deleteMany({ where: { opportunityId: opp.id } });
      for (const c of extraction.contacts) {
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

      await prisma.opportunity.update({
        where: { id: opp.id },
        data: {
          hasDirectContact: true,
          directContactScore: extraction.directContactScore,
          primaryContactMethod: extraction.primaryContact?.type || null,
          primaryContactValue: extraction.primaryContact?.value || null,
        },
      });
    }
  }

  console.log(`\n==========================================`);
  console.log(`Purged disqualified: ${purgedCount}`);
  console.log(`Pure verified buyer projects remaining: ${qualifiedCount}`);
  console.log(`==========================================\n`);

  // Formulate AI proposal for verified projects
  console.log("📝 Generating tailored AI proposals for pure projects...");
  for (const opp of qualifiedOpps) {
    try {
      console.log(`\nGenerating proposal for: "${opp.title.slice(0, 50)}"...`);
      const proposal = await projectProposalEngine.generateProposal(opp.id);
      console.log(`  ✅ Done! Channel: ${proposal.channel} | Lang: ${proposal.targetLanguageName}`);
      console.log(`  Subject: ${proposal.subject}`);
      console.log(`  Body excerpt: ${proposal.body.slice(0, 150)}...`);
    } catch (err: any) {
      console.error(`  ⚠️ Failed to generate proposal for ${opp.id}: ${err.message}`);
    }
  }

  // Pick the top qualified project and dispatch sample alert to WhatsApp (+989339455473)
  if (qualifiedOpps.length > 0) {
    const primeOpp = qualifiedOpps[0];
    console.log(`\n📲 Sending live sample WhatsApp alert for prime opportunity: "${primeOpp.title}"...`);
    const draft = await prisma.outreachDraft.findFirst({
      where: { opportunityId: primeOpp.id },
      orderBy: { createdAt: "desc" },
    });

    // Reset idempotency record so alert can send immediately
    await prisma.opportunityNotification.deleteMany({
      where: { opportunityId: primeOpp.id, channel: "WHATSAPP" },
    });

    const notifyRes = await notificationService.notifyIfQualified(primeOpp.id, {
      aiProposalText: draft?.body,
      aiProposalSubject: draft?.subject,
      outreachChannel: draft?.channel,
    });
    console.log("  WhatsApp dispatch result:", notifyRes);
  }

  // Update exports
  console.log("\n📄 Re-generating CSV exports...");
  const exports = await generateMotorBExports();
  console.log(`All listings: ${exports.allCount} rows -> ${exports.allFilePath}`);
  console.log(`Direct contact: ${exports.directCount} rows -> ${exports.directFilePath}`);
  console.log("\n✅ All tasks completed successfully!");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());

