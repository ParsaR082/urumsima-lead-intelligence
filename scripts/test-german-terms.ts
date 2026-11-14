export {};
const COMPLIANT_UA = "UrumSima-Opportunity-Intelligence/2.0 (contact: info@urumsima.com)";

async function queryNominatim(q: string) {
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
    q
  )}&format=json&addressdetails=1&extratags=1&limit=8`;

  const t0 = Date.now();
  const res = await fetch(url, {
    headers: { "User-Agent": COMPLIANT_UA, Accept: "application/json" },
    signal: AbortSignal.timeout(10000),
  });

  const latency = Date.now() - t0;
  if (!res.ok) {
    console.log(`[FAIL] "${q}" -> HTTP ${res.status}`);
    return [];
  }

  const items: any[] = await res.json();
  console.log(`[PASS] "${q}" -> ${items.length} records in ${latency}ms`);
  const results: any[] = [];
  for (const item of items) {
    const extra = item.extratags || {};
    const addr = item.address || {};
    const street = [addr.road, addr.house_number].filter(Boolean).join(" ");
    const name = item.name || item.display_name.split(",")[0];
    const website = extra.website || extra["contact:website"] || null;
    const phone = extra.phone || extra["contact:phone"] || null;
    const email = extra.email || extra["contact:email"] || null;

    console.log(`  • "${name}" | ${item.type || item.class} | ${street}, ${addr.city || addr.town || ""} | Web: ${website || "NONE"} | Phone: ${phone || "NONE"}`);
    results.push({ name, website, phone, email, addr, item });
  }
  return results;
}

async function main() {
  console.log("=== Testing German Local Business Terms ===");
  await queryNominatim("hotel Berlin");
  await new Promise((r) => setTimeout(r, 1100));
  await queryNominatim("restaurant Berlin");
  await new Promise((r) => setTimeout(r, 1100));
  await queryNominatim("bäckerei Berlin");
  await new Promise((r) => setTimeout(r, 1100));
  await queryNominatim("hotel München");
  await new Promise((r) => setTimeout(r, 1100));
  await queryNominatim("restaurant München");
  await new Promise((r) => setTimeout(r, 1100));
  await queryNominatim("bäckerei München");
  await new Promise((r) => setTimeout(r, 1100));
  await queryNominatim("hotel Hamburg");
  await new Promise((r) => setTimeout(r, 1100));
  await queryNominatim("restaurant Hamburg");
  await new Promise((r) => setTimeout(r, 1100));
  await queryNominatim("bäckerei Hamburg");
}

main().catch(console.error);

