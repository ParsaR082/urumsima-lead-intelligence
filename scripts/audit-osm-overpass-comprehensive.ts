import dotenv from "dotenv";
dotenv.config();

const COMPLIANT_UA = "UrumSima-Opportunity-Intelligence/2.0 (https://urumsima.com; contact: info@urumsima.com)";

interface EndpointReport {
  name: string;
  url: string;
  method: string;
  httpStatus: number | null;
  responseTimeMs: number;
  validRecordsCount: number;
  error?: string;
}

async function testEndpoint(
  name: string,
  url: string,
  method: "GET" | "POST" = "GET",
  body?: string
): Promise<EndpointReport> {
  const t0 = Date.now();
  try {
    const headers: Record<string, string> = {
      "User-Agent": COMPLIANT_UA,
      Accept: "*/*",
    };
    if (method === "POST") {
      headers["Content-Type"] = "application/x-www-form-urlencoded";
    }

    const res = await fetch(url, {
      method,
      headers,
      body,
      signal: AbortSignal.timeout(12000),
    });

    const latency = Date.now() - t0;
    const text = await res.text();
    let recordsCount = 0;

    if (res.ok) {
      try {
        const json = JSON.parse(text);
        if (Array.isArray(json)) {
          recordsCount = json.length;
        } else if (json.elements && Array.isArray(json.elements)) {
          recordsCount = json.elements.length;
        } else {
          recordsCount = 1; // e.g. status "OK"
        }
      } catch {
        recordsCount = text.includes("OK") || text.includes("Connected") ? 1 : 0;
      }
    }

    return {
      name,
      url,
      method,
      httpStatus: res.status,
      responseTimeMs: latency,
      validRecordsCount: recordsCount,
      error: res.ok ? undefined : text.slice(0, 100).replace(/\n/g, " "),
    };
  } catch (err: any) {
    return {
      name,
      url,
      method,
      httpStatus: null,
      responseTimeMs: Date.now() - t0,
      validRecordsCount: 0,
      error: err.message,
    };
  }
}

async function main() {
  console.log("==================================================================");
  console.log("   URUMSIMA V2 AUDIT: INDEPENDENT OSM & OVERPASS VERIFICATION");
  console.log("==================================================================\n");

  const endpointsToTest = [
    // 1. Nominatim
    { name: "Nominatim Status", url: "https://nominatim.openstreetmap.org/status.php", method: "GET" as const },
    {
      name: "Nominatim Search (Berlin Bakery)",
      url: "https://nominatim.openstreetmap.org/search?q=bakery+in+Berlin&format=json&limit=3",
      method: "GET" as const,
    },
    // 2. Overpass DE
    { name: "Overpass DE Status", url: "https://overpass-api.de/api/status", method: "GET" as const },
    {
      name: "Overpass DE Query (Berlin Shops)",
      url: "https://overpass-api.de/api/interpreter",
      method: "POST" as const,
      body: `data=${encodeURIComponent('[out:json][timeout:10];node["shop"="bakery"](around:2000, 52.52, 13.405);out 3;')}`,
    },
    // 3. Overpass Kumi
    { name: "Overpass Kumi Status", url: "https://overpass.kumi.systems/api/status", method: "GET" as const },
    {
      name: "Overpass Kumi Query (Berlin Shops)",
      url: "https://overpass.kumi.systems/api/interpreter",
      method: "POST" as const,
      body: `data=${encodeURIComponent('[out:json][timeout:10];node["shop"="bakery"](around:2000, 52.52, 13.405);out 3;')}`,
    },
    // 4. Overpass LZ4
    { name: "Overpass LZ4 Status", url: "https://lz4.overpass-api.de/api/status", method: "GET" as const },
    {
      name: "Overpass LZ4 Query (Berlin Shops)",
      url: "https://lz4.overpass-api.de/api/interpreter",
      method: "POST" as const,
      body: `data=${encodeURIComponent('[out:json][timeout:10];node["shop"="bakery"](around:2000, 52.52, 13.405);out 3;')}`,
    },
    // 5. Overpass Switzerland
    { name: "Overpass OSM-CH Status", url: "https://overpass.osm.ch/api/status", method: "GET" as const },
    {
      name: "Overpass OSM-CH Query (Berlin Shops)",
      url: "https://overpass.osm.ch/api/interpreter",
      method: "POST" as const,
      body: `data=${encodeURIComponent('[out:json][timeout:10];node["shop"="bakery"](around:2000, 52.52, 13.405);out 3;')}`,
    },
  ];

  console.log("--- PART 1: Testing Individual Endpoints & Mirrors ---");
  for (const ep of endpointsToTest) {
    const report = await testEndpoint(ep.name, ep.url, ep.method, ep.body);
    const statusStr = report.httpStatus ? `HTTP ${report.httpStatus}` : "FAILED";
    console.log(
      `[${report.validRecordsCount > 0 ? "PASS" : "WARN"}] ${report.name.padEnd(38)} | ${statusStr.padEnd(8)} | ${report.responseTimeMs}ms | Records: ${report.validRecordsCount} ${report.error ? `| Note: ${report.error}` : ""}`
    );
    // Pause 500ms between calls
    await new Promise((r) => setTimeout(r, 500));
  }

  console.log("\n--- PART 2: Real Geographic Discovery Coverage ---");
  const { OsmBusinessAdapter } = await import("../src/modules/sources/adapters/osm-business.adapter.js");
  const adapter = new OsmBusinessAdapter();

  const geoSuites = [
    { countryCode: "GLOBAL", countryName: "Worldwide", city: "All" },
    { countryCode: "DE", countryName: "Germany", city: "Berlin", expectedCountry: "Deutschland" },
    { countryCode: "US", countryName: "United States", city: "New York", expectedCountry: "United States" },
    { countryCode: "FR", countryName: "France", city: "Paris", expectedCountry: "France" },
    { countryCode: "AE", countryName: "United Arab Emirates", city: "Dubai", expectedCountry: "الإمارات" },
    { countryCode: "JP", countryName: "Japan", city: "Tokyo", expectedCountry: "日本" },
  ];

  for (const suite of geoSuites) {
    const t0 = Date.now();
    try {
      const results = await adapter.search({
        countryCode: suite.countryCode,
        countryName: suite.countryName,
        city: suite.city,
        limit: 3,
      });

      const latency = Date.now() - t0;
      console.log(
        `\n[GEO TEST] ${suite.countryName} (${suite.city}): ${results.length} records retrieved in ${latency}ms`
      );

      results.forEach((r, idx) => {
        console.log(`  Record #${idx + 1}:`);
        console.log(`    Name:       "${r.name}"`);
        console.log(`    City:       ${r.city || "N/A"}`);
        console.log(`    Country:    ${r.countryName} (${r.countryCode})`);
        console.log(`    Address:    ${r.address || "N/A"}`);
        console.log(`    Website:    ${r.websiteUrl || "None"}`);
        console.log(`    Coordinates: lat: ${r.latitude}, lon: ${r.longitude}`);
        console.log(`    Provenance: ${JSON.stringify(r.provenance || (r as any).fieldProvenance)}`);
      });
    } catch (err: any) {
      console.error(`[FAIL] ${suite.countryName}: ${err.message}`);
    }
  }
}

main();
