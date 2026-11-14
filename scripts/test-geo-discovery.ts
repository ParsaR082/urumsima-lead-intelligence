import { OsmBusinessAdapter } from "../src/modules/sources/adapters/osm-business.adapter.js";

const adapter = new OsmBusinessAdapter();

async function run() {
  const testCases = [
    { countryCode: "GLOBAL", countryName: "Worldwide", city: "All" },
    { countryCode: "DE", countryName: "Germany", city: "Berlin" },
    { countryCode: "US", countryName: "United States", city: "New York" },
    { countryCode: "FR", countryName: "France", city: "Paris" },
    { countryCode: "AE", countryName: "United Arab Emirates", city: "Dubai" },
    { countryCode: "JP", countryName: "Japan", city: "Tokyo" },
  ];

  for (const tc of testCases) {
    const t0 = Date.now();
    try {
      const results = await adapter.search({ ...tc, limit: 3 });
      console.log(`[PASS] ${tc.countryName} (${tc.city}): ${results.length} leads found in ${Date.now() - t0}ms`);
      if (results[0]) {
        console.log(`  Sample: "${results[0].name}" | City: ${results[0].city || "N/A"} | Web: ${results[0].websiteUrl || "None"}`);
      }
    } catch (err: any) {
      console.log(`[FAIL] ${tc.countryName} (${tc.city}): ${err.message}`);
    }
  }
}

run();
