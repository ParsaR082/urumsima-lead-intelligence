export {};
const COMPLIANT_UA = "UrumSima-Opportunity-Intelligence/2.0 (contact: info@urumsima.com)";

async function testStructured(city: string, amenityOrShop: string) {
  // Try structured query
  const params = new URLSearchParams({
    city,
    country: "Germany",
    format: "json",
    addressdetails: "1",
    extratags: "1",
    limit: "5",
  });
  if (["hotel", "restaurant", "cafe"].includes(amenityOrShop)) {
    params.set("amenity", amenityOrShop);
  } else {
    params.set("q", `${amenityOrShop} in ${city}, Germany`);
  }

  const url = `https://nominatim.openstreetmap.org/search?${params.toString()}`;
  const t0 = Date.now();
  const res = await fetch(url, {
    headers: { "User-Agent": COMPLIANT_UA, Accept: "application/json" },
    signal: AbortSignal.timeout(8000),
  });

  const latency = Date.now() - t0;
  if (!res.ok) {
    console.log(`[FAIL] ${city} ${amenityOrShop} -> HTTP ${res.status}`);
    return;
  }

  const items: any[] = await res.json();
  console.log(`[PASS] ${city} ${amenityOrShop} -> ${items.length} records in ${latency}ms`);
  for (const item of items) {
    const extra = item.extratags || {};
    const addr = item.address || {};
    const street = [addr.road, addr.house_number].filter(Boolean).join(" ");
    console.log(`  • "${item.name}" | Addr: ${street}, ${addr.postcode || ""} ${addr.city || city} | Web: ${extra.website || extra['contact:website'] || "NONE"} | Phone: ${extra.phone || extra['contact:phone'] || "NONE"}`);
  }
}

async function main() {
  await testStructured("Berlin", "hotel");
  await new Promise((r) => setTimeout(r, 1100));
  await testStructured("Munich", "hotel");
  await new Promise((r) => setTimeout(r, 1100));
  await testStructured("Hamburg", "hotel");
  await new Promise((r) => setTimeout(r, 1100));
  await testStructured("Berlin", "restaurant");
  await new Promise((r) => setTimeout(r, 1100));
  await testStructured("Munich", "restaurant");
  await new Promise((r) => setTimeout(r, 1100));
  await testStructured("Hamburg", "restaurant");
}

main().catch(console.error);

