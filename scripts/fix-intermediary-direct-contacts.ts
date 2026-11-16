import prisma from "../src/lib/db/prisma";

async function main() {
  console.log("=== Cleaning up false direct contacts from Intermediary Platforms ===");

  const walledSources = [
    "karlancer-telegram",
    "ponisha-telegram",
    "freelancer-projects",
    "upwork-feed",
  ];

  // 1. Delete false contacts from Contact table that point to platform domains or handles
  const deletedContacts = await prisma.contact.deleteMany({
    where: {
      OR: [
        { value: { contains: "karlancer", mode: "insensitive" } },
        { value: { contains: "ponisha", mode: "insensitive" } },
        { value: { contains: "freelancer.com", mode: "insensitive" } },
        { value: { contains: "upwork.com", mode: "insensitive" } },
        { sourceProvider: { in: walledSources }, type: "WEBSITE_FORM" },
      ],
    },
  });
  console.log(`Deleted ${deletedContacts.count} false platform contacts.`);

  // 2. Find opportunities from walled sources that were marked with direct contact
  const oppsToFix = await prisma.opportunity.findMany({
    where: {
      projectListing: {
        sourcePlatform: { in: walledSources },
      },
      hasDirectContact: true,
    },
    include: {
      projectListing: true,
      contacts: true,
    },
  });

  console.log(`Found ${oppsToFix.length} intermediary opportunities marked as hasDirectContact: true`);

  let cleanedCount = 0;
  for (const opp of oppsToFix) {
    // Check if there is any genuine personal contact remaining (e.g. real 09... phone number or personal email)
    const validContacts = opp.contacts.filter((c) => {
      const v = c.value.toLowerCase();
      return (
        !v.includes("karlancer") &&
        !v.includes("ponisha") &&
        !v.includes("freelancer") &&
        !v.includes("upwork") &&
        c.type !== "WEBSITE_FORM"
      );
    });

    if (validContacts.length === 0) {
      // No genuine personal direct contact -> reset to false and cap score
      await prisma.opportunity.update({
        where: { id: opp.id },
        data: {
          hasDirectContact: false,
          directContactScore: 10,
          primaryContactMethod: null,
          primaryContactValue: null,
          primaryContactUrl: null,
          primaryContactVerificationStatus: null,
          scoreOverall: 58,
          priority: "LOW",
          status: "QUALIFIED",
        },
      });

      if (opp.projectListing) {
        await prisma.projectListingDetails.update({
          where: { id: opp.projectListing.id },
          data: {
            hasDirectContact: false,
            directContactScore: 10,
          },
        });
      }
      cleanedCount++;
    }
  }

  console.log(`Cleaned and updated ${cleanedCount} opportunities.`);

  // 3. Verify counts
  const directTotal = await prisma.opportunity.count({
    where: {
      type: "PROJECT_LISTING",
      hasDirectContact: true,
    },
  });

  const karlancerDirect = await prisma.opportunity.count({
    where: {
      projectListing: { sourcePlatform: "karlancer-telegram" },
      hasDirectContact: true,
    },
  });

  const ponishaDirect = await prisma.opportunity.count({
    where: {
      projectListing: { sourcePlatform: "ponisha-telegram" },
      hasDirectContact: true,
    },
  });

  console.log(`\nVerified Results:`);
  console.log(`Total Project Listings with Direct Contact: ${directTotal}`);
  console.log(`Karlancer Listings with Direct Contact: ${karlancerDirect}`);
  console.log(`Ponisha Listings with Direct Contact: ${ponishaDirect}`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());

