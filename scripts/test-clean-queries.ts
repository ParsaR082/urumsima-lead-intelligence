export {};
const COMPLIANT_UA = "UrumSima-Opportunity-Intelligence/2.0 (contact: info@urumsima.com)";

async function queryTerm(term: string, city: string) {
  const q = `${term} ${city}`;
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
    q
  )}&format=json&addressdetails=1&extratags=1&limit=5`;

  const t0 = Date.now();
  const res = await fetch(url, {
    headers: { "User-Agent": COMPLIANT_UA, Accept: "application/json" },
    signal: AbortSignal.timeout(10000),
  });

  const latency = Date.now() - t0;
  if (!res.ok) {
    console.log(`[FAIL] ${q} -> HTTP ${res.status} in ${latency}ms`);
    return;
  }

  const items: any[] = await res.json();
  console.log(`[PASS] "${q}" -> ${items.length} records in ${latency}ms`);
  for (const item of items) {
    const extra = item.extratags || {};
    console.log(`  - "${item.name || item.display_name.split(",")[0]}" | Category: ${item.type || item.class} | Web: ${extra.website || extra['contact:website'] || "NONE"} | Phone: ${extra.phone || extra['contact:phone'] || "NONE"}`);
  }
}

async function main() {
  const tests = [
    { term: "hotel", city: "Munich" },
    { term: "restaurant", city: "Munich" },
    { term: "bakery", city: "Munich" },
    { term: "hotel", city: "Berlin" },
    { term: "restaurant", city: "Berlin" },
    { term: "bakery", city: "Berlin" },
    { term: "hotel", city: "Hamburg" },
    { term: "restaurant", city: "Hamburg" },
    { term: "bakery", city: "Hamburg" },
  ];

  for (const t of tests) {
    try {
      await queryTerm(t.term, t.city);
    } catch (err: any) {
      console.log(`[ERROR] "${t.term} ${t.city}": ${err.message}`);
    }
    await new Promise((r) => setTimeout(r, 1100)); // 1 req/sec policy
  }
}

main().catch(console.error);

