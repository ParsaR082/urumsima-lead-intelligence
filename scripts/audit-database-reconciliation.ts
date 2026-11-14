import prisma from "../src/lib/db/prisma";

async function reconcileDatabase() {
  console.log("=========================================================================");
  console.log("   URUMSIMA V2: DATABASE RECONCILIATION & COUNT AUDIT");
  console.log("=========================================================================\n");

  // 1. Total Lead records
  const totalLeads = await prisma.lead.count();
  console.log(`1. Total Lead records in DB: ${totalLeads}`);

  // 2. Total Opportunity records
  const totalOpportunities = await prisma.opportunity.count();
  console.log(`2. Total Opportunity records in DB: ${totalOpportunities}`);

  // Opportunities by Type
  const oppsByType = await prisma.opportunity.groupBy({
    by: ["type"],
    _count: { id: true },
  });
  console.log("   Opportunities by Type:", oppsByType);

  // Opportunities by Status (Active vs Archived vs Suppressed)
  const oppsByStatus = await prisma.opportunity.groupBy({
    by: ["status"],
    _count: { id: true },
  });
  console.log("   Opportunities by Status:", oppsByStatus);

  const archivedOpps = await prisma.opportunity.count({ where: { archivedAt: { not: null } } });
  const dncOpps = await prisma.opportunity.count({ where: { isDoNotContact: true } });
  console.log(`   Archived Opportunities: ${archivedOpps}, Do-Not-Contact (Suppressed): ${dncOpps}`);

  // Leads by Status
  const leadsByStatus = await prisma.lead.groupBy({
    by: ["leadStatus"],
    _count: { id: true },
  });
  console.log("   Leads by Status:", leadsByStatus);
  const dncLeads = await prisma.lead.count({ where: { isDoNotContact: true } });
  console.log(`   Do-Not-Contact Leads: ${dncLeads}`);

  // 3. Campaigns and their associated Opportunities/Leads
  const campaigns = await prisma.campaign.findMany({
    include: {
      _count: {
        select: { opportunities: true, leads: true },
      },
    },
    orderBy: { createdAt: "asc" },
  });
  console.log("\n3. Campaigns in DB:");
  for (const c of campaigns) {
    console.log(`   - Campaign ID: ${c.id} | Name: "${c.name}" | Mode: ${c.discoveryMode} | Opps: ${c._count.opportunities} | Leads: ${c._count.leads}`);
  }

  // Find the Germany Pilot Campaign
  const germanyCampaign = campaigns.find((c) => c.name.includes("GERMANY_PILOT"));
  console.log(`\n4. Germany Pilot Campaign ID: ${germanyCampaign?.id}`);

  // Opportunities linked to Germany Campaign
  const germanyOppLinks = germanyCampaign
    ? await prisma.campaignOpportunity.findMany({
        where: { campaignId: germanyCampaign.id },
        include: { opportunity: { include: { businessLead: true, sources: true } } },
      })
    : [];
  console.log(`   Total Opportunity links in Germany Campaign: ${germanyOppLinks.length}`);

  // Distinct Opportunities created during Germany Pilot timeframe or linked to Germany Campaign
  // Check when records were created
  const leadsGroupedByCreation = await prisma.$queryRaw<any[]>`
    SELECT 
      CASE 
        WHEN "createdAt" >= '2026-11-14 10:45:00'::timestamp THEN 'GERMANY_PILOT'
        WHEN "createdAt" >= '2026-11-14 00:00:00'::timestamp THEN 'PRE_PILOT_VERIFICATION'
        ELSE 'LEGACY'
      END as creation_cohort,
      COUNT(*)::int as count
    FROM "Lead"
    GROUP BY 1
    ORDER BY 1;
  `;
  console.log("\n5. Leads by Creation Cohort (Raw SQL):", leadsGroupedByCreation);

  const oppsGroupedByCreation = await prisma.$queryRaw<any[]>`
    SELECT 
      CASE 
        WHEN "createdAt" >= '2026-11-14 10:45:00'::timestamp THEN 'GERMANY_PILOT'
        WHEN "createdAt" >= '2026-11-14 00:00:00'::timestamp THEN 'PRE_PILOT_VERIFICATION'
        ELSE 'LEGACY'
      END as creation_cohort,
      COUNT(*)::int as count
    FROM "Opportunity"
    GROUP BY 1
    ORDER BY 1;
  `;
  console.log("\n6. Opportunities by Creation Cohort (Raw SQL):", oppsGroupedByCreation);

  // Exact difference between Leads and Opportunities
  // How many leads are NOT linked to opportunities or vice-versa?
  console.log("\n7. Analyzing Lead vs Opportunity Record Structure:");
  // Let's inspect the 36 leads prior to Germany pilot
  const prePilotLeads = await prisma.lead.findMany({
    where: { createdAt: { lt: new Date("2026-11-14T10:45:00Z") } },
    select: { id: true, name: true, createdAt: true },
  });
  console.log(`   Pre-pilot Leads count: ${prePilotLeads.length}`);

  const prePilotOpps = await prisma.opportunity.findMany({
    where: { createdAt: { lt: new Date("2026-11-14T10:45:00Z") } },
    select: { id: true, title: true, type: true, createdAt: true },
  });
  console.log(`   Pre-pilot Opps count: ${prePilotOpps.length}`);
  console.log("   Pre-pilot Opps types:", prePilotOpps.map((o) => `${o.title.slice(0, 25)} (${o.type})`));

  // Pilot created leads & opps
  const pilotLeads = await prisma.lead.findMany({
    where: { createdAt: { gte: new Date("2026-11-14T10:45:00Z") } },
    select: { id: true, name: true, createdAt: true },
  });
  console.log(`   Pilot Leads count: ${pilotLeads.length}`);

  const pilotOpps = await prisma.opportunity.findMany({
    where: { createdAt: { gte: new Date("2026-11-14T10:45:00Z") } },
    select: { id: true, title: true, type: true, createdAt: true },
  });
  console.log(`   Pilot Opps count: ${pilotOpps.length}`);

  // OpportunityMerge count
  const merges = await prisma.opportunityMerge.count();
  console.log(`\n8. Merged Opportunities in DB: ${merges}`);

  // Duplicate Sources
  const duplicateSources = await prisma.sourceRecord.groupBy({
    by: ["opportunityId"],
    _count: { id: true },
    having: { id: { _count: { gt: 1 } } },
  });
  console.log(`   Opportunities with multiple sources linked (duplicates merged/linked): ${duplicateSources.length}`);

  process.exit(0);
}

reconcileDatabase().catch((err) => {
  console.error(err);
  process.exit(1);
});

