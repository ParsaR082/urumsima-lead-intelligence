import dotenv from "dotenv";
dotenv.config();

const endpoints = [
  { name: "Nominatim Status", url: "https://nominatim.openstreetmap.org/status.php" },
  { name: "Nominatim Search Test", url: "https://nominatim.openstreetmap.org/search?q=bakery+in+Berlin&format=json&limit=1" },
  { name: "Overpass DE Status", url: "https://overpass-api.de/api/status" },
  { name: "Overpass LZ4 Status", url: "https://lz4.overpass-api.de/api/status" },
  { name: "Overpass Kumi Status", url: "https://overpass.kumi.systems/api/status" },
];

const compliantUA = "UrumSima-Opportunity-Intelligence/2.0 (contact: info@urumsima.com)";

async function run() {
  console.log("Starting test...");
  for (const ep of endpoints) {
    const t0 = Date.now();
    try {
      const res = await fetch(ep.url, {
        headers: { "User-Agent": compliantUA, Accept: "*/*" },
        signal: AbortSignal.timeout(6000),
      });
      const text = await res.text();
      console.log(`[PASS] ${ep.name} -> HTTP ${res.status} (${Date.now() - t0}ms): ${text.slice(0, 40).replace(/\n/g, " ")}`);
    } catch (err: any) {
      console.log(`[FAIL] ${ep.name} -> Error (${Date.now() - t0}ms): ${err.message}`);
    }
  }
}

run();

