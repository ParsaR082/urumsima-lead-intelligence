import { OverpassDiscoveryProvider } from "../src/modules/discovery/providers/overpass.provider.js";
import { processAndSaveDiscoveredLead } from "../src/modules/lead-management/lead-service.js";
import prisma from "../src/lib/db/prisma.js";

async function main() {
  console.log("⚡ Starting 100% Real Live Discovery (all_industries in Berlin)...");

  const provider = new OverpassDiscoveryProvider();
  const searchResults = await provider.search({
    countryCode: "DE",
    countryName: "Germany",
    city: "Berlin",
    industryKey: "all_industries",
    keywords: [],
    languages: ["fa", "en"],
    maxResults: 10,
  });

  console.log(`\n✔ Discovered ${searchResults.length} LIVE real businesses from OpenStreetMap/Nominatim:`);
  for (const r of searchResults) {
    console.log(`- [${r.name}]`);
    console.log(`  Category: ${r.category}`);
    console.log(`  Address:  ${r.address || "N/A"}`);
    console.log(`  Website:  ${r.websiteUrl || "None"}`);
    console.log(`  Phone:    ${r.phone || "None"}`);
    console.log(`  Email:    ${r.email || "None"}`);
    console.log(`  IG:       ${r.instagramUrl || "None"}`);
    console.log(`  FB:       ${r.facebookUrl || "None"}`);
    console.log(`  WhatsApp: ${r.whatsappPhone || "None"}`);

    const saved = await processAndSaveDiscoveredLead(r);
    console.log(`  -> Saved to DB with ID: ${saved.leadId}, isNew: ${saved.isNew}\n`);
  }

  const dbCount = await prisma.lead.count();
  console.log(`\n✔ Verified Database Lead Count: ${dbCount} real records in PostgreSQL.`);
  await prisma.$disconnect();
}

main().catch((err) => {
  console.error("Discovery error:", err);
  process.exit(1);
});

