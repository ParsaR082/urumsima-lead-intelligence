import dotenv from "dotenv";
dotenv.config();

const COMPLIANT_UA = "UrumSima-Opportunity-Intelligence/2.0 (contact: info@urumsima.com)";

interface ProviderHarvestResult {
  source: string;
  city: string;
  query: string;
  totalFound: number;
  withWebsite: number;
  withPhone: number;
  withEmail: number;
  sampleBusinesses: any[];
}

async function testNominatimCity(city: string, category: string, limit: number = 10): Promise<ProviderHarvestResult> {
  const query = `${category} in ${city}, Germany`;
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
    query
  )}&format=json&addressdetails=1&extratags=1&limit=${limit}`;

  const res = await fetch(url, {
    headers: { "User-Agent": COMPLIANT_UA, Accept: "application/json" },
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) {
    throw new Error(`Nominatim HTTP ${res.status}: ${res.statusText}`);
  }

  const items: any[] = await res.json();
  let withWebsite = 0;
  let withPhone = 0;
  let withEmail = 0;
  const sampleBusinesses: any[] = [];

  for (const item of items) {
    const extra = item.extratags || {};
    const website = extra.website || extra["contact:website"] || extra.url || null;
    const phone = extra.phone || extra["contact:phone"] || null;
    const email = extra.email || extra["contact:email"] || null;

    if (website) withWebsite++;
    if (phone) withPhone++;
    if (email) withEmail++;

    sampleBusinesses.push({
      osmId: `${item.osm_type}/${item.osm_id}`,
      name: item.name || item.display_name.split(",")[0],
      category: item.type || item.class,
      address: item.display_name,
      lat: item.lat,
      lon: item.lon,
      website,
      phone,
      email,
    });
  }

  return {
    source: "Nominatim POI Search",
    city,
    query,
    totalFound: items.length,
    withWebsite,
    withPhone,
    withEmail,
    sampleBusinesses,
  };
}

async function testOverpassCity(city: string, tag: string, lat: number, lon: number, radius: number = 5000, limit: number = 10): Promise<ProviderHarvestResult> {
  const query = `
    [out:json][timeout:20];
    (
      node[${tag}](around:${radius}, ${lat}, ${lon});
      way[${tag}](around:${radius}, ${lat}, ${lon});
    );
    out center ${limit};
  `.trim();

  const mirrors = [
    "https://overpass.osm.ch/api/interpreter",
    "https://overpass-api.de/api/interpreter",
    "https://lz4.overpass-api.de/api/interpreter",
  ];

  let lastErr: any = null;
  for (const mirror of mirrors) {
    try {
      const res = await fetch(mirror, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent": COMPLIANT_UA,
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: AbortSignal.timeout(10000),
      });

      if (!res.ok) {
        lastErr = new Error(`Mirror ${new URL(mirror).hostname} HTTP ${res.status}`);
        continue;
      }

      const data = await res.json();
      const elements: any[] = data.elements || [];

      let withWebsite = 0;
      let withPhone = 0;
      let withEmail = 0;
      const sampleBusinesses: any[] = [];

      for (const el of elements) {
        const tags = el.tags || {};
        const website = tags.website || tags["contact:website"] || null;
        const phone = tags.phone || tags["contact:phone"] || null;
        const email = tags.email || tags["contact:email"] || null;

        if (website) withWebsite++;
        if (phone) withPhone++;
        if (email) withEmail++;

        sampleBusinesses.push({
          osmId: `${el.type}/${el.id}`,
          name: tags.name || "Unnamed",
          category: tags.amenity || tags.shop || tags.tourism || "commercial",
          lat: el.lat || el.center?.lat,
          lon: el.lon || el.center?.lon,
          website,
          phone,
          email,
        });
      }

      return {
        source: `Overpass QL (${new URL(mirror).hostname})`,
        city,
        query: tag,
        totalFound: elements.length,
        withWebsite,
        withPhone,
        withEmail,
        sampleBusinesses,
      };
    } catch (err: any) {
      lastErr = err;
    }
  }

  throw lastErr || new Error("All Overpass mirrors failed");
}

async function main() {
  console.log("=================================================================");
  console.log("   GERMANY PILOT: PROVIDER AUDIT (MUNICH, BERLIN, HAMBURG)      ");
  console.log("=================================================================\n");

  const cities = [
    { name: "Munich", lat: 48.137154, lon: 11.576124 },
    { name: "Berlin", lat: 52.520008, lon: 13.404954 },
    { name: "Hamburg", lat: 53.551086, lon: 9.993682 },
  ];

  for (const c of cities) {
    console.log(`\n------------------ CITY: ${c.name.toUpperCase()} ------------------`);

    // 1. Nominatim Hotel Discovery
    try {
      console.log(`[Nominatim] Querying hotels & accommodation in ${c.name}...`);
      const nomHotel = await testNominatimCity(c.name, "hotel", 8);
      console.log(`  Found: ${nomHotel.totalFound} | With Website: ${nomHotel.withWebsite} | With Phone: ${nomHotel.withPhone}`);
      for (const s of nomHotel.sampleBusinesses.slice(0, 2)) {
        console.log(`    • "${s.name}" | Web: ${s.website || "NONE"} | Phone: ${s.phone || "NONE"}`);
      }
    } catch (err: any) {
      console.log(`  [Nominatim Failed]: ${err.message}`);
    }

    await new Promise((r) => setTimeout(r, 1000)); // Respect 1 req/sec policy

    // 2. Nominatim Restaurant & Bakery Discovery
    try {
      console.log(`[Nominatim] Querying restaurants & bakeries in ${c.name}...`);
      const nomFood = await testNominatimCity(c.name, "bakeries and cafes", 8);
      console.log(`  Found: ${nomFood.totalFound} | With Website: ${nomFood.withWebsite} | With Phone: ${nomFood.withPhone}`);
      for (const s of nomFood.sampleBusinesses.slice(0, 2)) {
        console.log(`    • "${s.name}" | Web: ${s.website || "NONE"} | Phone: ${s.phone || "NONE"}`);
      }
    } catch (err: any) {
      console.log(`  [Nominatim Failed]: ${err.message}`);
    }

    await new Promise((r) => setTimeout(r, 1000));

    // 3. Overpass QL Query
    try {
      console.log(`[Overpass QL] Querying shop tags in ${c.name}...`);
      const overpassRes = await testOverpassCity(c.name, '"shop"="boutique"', c.lat, c.lon, 6000, 8);
      console.log(`  [PASS via ${overpassRes.source}] Found: ${overpassRes.totalFound} | With Website: ${overpassRes.withWebsite} | With Phone: ${overpassRes.withPhone}`);
      for (const s of overpassRes.sampleBusinesses.slice(0, 2)) {
        console.log(`    • "${s.name}" | Web: ${s.website || "NONE"} | Phone: ${s.phone || "NONE"}`);
      }
    } catch (err: any) {
      console.log(`  [Overpass Failed]: ${err.message}`);
    }
  }
}

main().catch(console.error);

