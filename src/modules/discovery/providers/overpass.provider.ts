import {
  BusinessDiscoveryProvider,
  BusinessSearchInput,
  ProviderBusinessResult,
  ProviderConnectionResult,
} from "../types";
import logger from "@/lib/logger";

const OVERPASS_MIRRORS = [
  process.env.OVERPASS_API_URL || "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.osm.ch/api/interpreter",
  "https://lz4.overpass-api.de/api/interpreter",
];

// Pre-indexed coordinate centers for instantaneous queries
const CITY_COORDINATES: Record<string, { lat: number; lon: number; radius: number }> = {
  // Germany
  berlin: { lat: 52.52, lon: 13.405, radius: 12000 },
  münchen: { lat: 48.1351, lon: 11.582, radius: 10000 },
  munich: { lat: 48.1351, lon: 11.582, radius: 10000 },
  hamburg: { lat: 53.5511, lon: 9.9937, radius: 10000 },
  frankfurt: { lat: 50.1109, lon: 8.6821, radius: 8000 },
  köln: { lat: 50.9375, lon: 6.9603, radius: 8000 },
  cologne: { lat: 50.9375, lon: 6.9603, radius: 8000 },
  stuttgart: { lat: 48.7758, lon: 9.1829, radius: 8000 },
  düsseldorf: { lat: 51.2277, lon: 6.7735, radius: 8000 },
  leipzig: { lat: 51.3397, lon: 12.3731, radius: 8000 },
  dortmund: { lat: 51.5136, lon: 7.4653, radius: 8000 },
  essen: { lat: 51.4556, lon: 7.0116, radius: 8000 },
  bremen: { lat: 53.0793, lon: 8.8017, radius: 8000 },
  dresden: { lat: 51.0504, lon: 13.7373, radius: 8000 },
  hannover: { lat: 52.3759, lon: 9.732, radius: 8000 },
  nürnberg: { lat: 49.4521, lon: 11.0767, radius: 8000 },
  // UAE
  dubai: { lat: 25.2048, lon: 55.2708, radius: 15000 },
  "abu dhabi": { lat: 24.4539, lon: 54.3773, radius: 15000 },
  sharjah: { lat: 25.3463, lon: 55.4209, radius: 10000 },
  ajman: { lat: 25.4052, lon: 55.5136, radius: 8000 },
  // France
  paris: { lat: 48.8566, lon: 2.3522, radius: 10000 },
  lyon: { lat: 45.764, lon: 4.8357, radius: 8000 },
  marseille: { lat: 43.2965, lon: 5.3698, radius: 8000 },
  // UK
  london: { lat: 51.5074, lon: -0.1278, radius: 15000 },
  manchester: { lat: 53.4808, lon: -2.2426, radius: 10000 },
  birmingham: { lat: 52.4862, lon: -1.8904, radius: 10000 },
  // Turkey
  istanbul: { lat: 41.0082, lon: 28.9784, radius: 15000 },
  ankara: { lat: 39.9334, lon: 32.8597, radius: 12000 },
  izmir: { lat: 38.4237, lon: 27.1428, radius: 10000 },
  antalya: { lat: 36.8969, lon: 30.7133, radius: 10000 },
  // Iran
  tehran: { lat: 35.6892, lon: 51.389, radius: 15000 },
  isfahan: { lat: 32.6546, lon: 51.668, radius: 12000 },
  mashhad: { lat: 36.2605, lon: 59.6168, radius: 12000 },
  shiraz: { lat: 29.5918, lon: 52.5837, radius: 12000 },
  tabriz: { lat: 38.08, lon: 46.2919, radius: 12000 },
  karaj: { lat: 35.84, lon: 50.9391, radius: 12000 },
  urmia: { lat: 37.5527, lon: 45.0761, radius: 10000 },
  rasht: { lat: 37.2808, lon: 49.5832, radius: 10000 },
  // Canada / USA / Others
  toronto: { lat: 43.6532, lon: -79.3832, radius: 15000 },
  vancouver: { lat: 49.2827, lon: -123.1207, radius: 12000 },
  "new york": { lat: 40.7128, lon: -74.006, radius: 15000 },
  amsterdam: { lat: 52.3676, lon: 4.9041, radius: 10000 },
  vienna: { lat: 48.2082, lon: 16.3738, radius: 10000 },
  zurich: { lat: 47.3769, lon: 8.5417, radius: 10000 },
};

const COMPLIANT_USER_AGENT =
  "UrumSima-Opportunity-Intelligence/2.0 (https://urumsima.com; contact: info@urumsima.com)";

export class OverpassDiscoveryProvider implements BusinessDiscoveryProvider {
  id = "overpass";
  displayName = "OpenStreetMap / Overpass & Nominatim (Live Real Data)";

  private getEndpoint(): string {
    return process.env.OVERPASS_API_URL || OVERPASS_MIRRORS[0];
  }

  isConfigured(): boolean {
    return true;
  }

  async testConnection(): Promise<ProviderConnectionResult> {
    const start = Date.now();

    // 1. Test official Nominatim status (Fastly CDN, highly resilient and reliable)
    try {
      const nomRes = await fetch("https://nominatim.openstreetmap.org/status.php", {
        headers: {
          "User-Agent": COMPLIANT_USER_AGENT,
          Accept: "*/*",
        },
        signal: AbortSignal.timeout(5000),
      });
      if (nomRes.ok) {
        return {
          success: true,
          message: "اتصال به شبکه جهانی داده‌های زنده OpenStreetMap برقرار است (Nominatim / Fastly CDN فعال)",
          latencyMs: Date.now() - start,
        };
      }
    } catch {
      // Fallback to Overpass status mirrors below
    }

    // 2. Fallback to Overpass status mirrors
    const candidateEndpoints = [
      this.getEndpoint().replace(/\/interpreter\/?$/, "/status"),
      "https://overpass.kumi.systems/api/status",
      "https://lz4.overpass-api.de/api/status",
      "https://overpass.osm.ch/api/status",
    ];

    for (const statusUrl of candidateEndpoints) {
      try {
        const statusRes = await fetch(statusUrl, {
          headers: {
            "User-Agent": COMPLIANT_USER_AGENT,
            Accept: "*/*",
          },
          signal: AbortSignal.timeout(4000),
        });

        const statusText = await statusRes.text().catch(() => "");
        const latency = Date.now() - start;

        if (statusRes.ok && (statusText.includes("Connected as") || statusText.includes("Rate limit") || statusText.includes("OK"))) {
          return {
            success: true,
            message: `ارتباط با سرور Overpass OpenStreetMap برقرار است (${new URL(statusUrl).hostname})`,
            latencyMs: latency,
          };
        }
      } catch {
        continue;
      }
    }

    return {
      success: false,
      message: `ارتباط با سرورهای نقشه موقتاً با تاخیر مواجه شد. در صورت فعال بودن VPN، تغییر سرور پیشنهاد می‌شود.`,
      latencyMs: Date.now() - start,
    };
  }

  async search(input: BusinessSearchInput): Promise<ProviderBusinessResult[]> {
    const cityClean = input.city.trim();
    const cityKey = cityClean.toLowerCase();
    const limit = Math.min(input.maxResults, 100);

    const isAllIndustries =
      !input.industryKey ||
      input.industryKey === "all_industries" ||
      input.industryKey === "all" ||
      input.industryKey === "other_custom";

    // 1. Map industry to search terms
    let searchTerms: string[] = [];
    if (isAllIndustries) {
      searchTerms = [
        "boutique",
        "hotel",
        "restaurant",
        "store",
        "salon",
        "shop",
        "clinic",
        "cafe",
        "furniture",
        "auto",
        "company",
        "agency",
      ];
    } else if (input.industryKey === "clothing_shoes") {
      searchTerms = ["shoes", "clothing", "boutique", "fashion", "footwear", "leather"];
    } else if (input.industryKey === "electronics_mobile") {
      searchTerms = ["electronics", "mobile phone", "computer", "smartphone", "telecom"];
    } else if (input.industryKey === "furniture_interior") {
      searchTerms = ["furniture", "interior design", "kitchen", "decor", "carpentry"];
    } else if (input.industryKey === "industrial_mfg" || input.industryKey === "factories_workshops") {
      searchTerms = ["factory", "industrial", "manufacturer", "workshop", "production"];
    } else if (input.industryKey === "construction_materials") {
      searchTerms = ["construction", "building materials", "hardware store", "paint", "tiles"];
    } else if (input.industryKey === "automotive") {
      searchTerms = ["car repair", "car dealer", "automotive", "motorcycle", "auto service"];
    } else if (input.industryKey === "import_export") {
      searchTerms = ["import export", "trading", "logistics", "freight forwarding"];
    } else if (input.industryKey === "wholesale_distribution") {
      searchTerms = ["wholesale", "distributor", "warehouse", "cash and carry"];
    } else if (input.industryKey === "hospitality_tourism") {
      searchTerms = ["hotel", "restaurant", "cafe", "hostel", "travel agency"];
    } else if (input.industryKey === "beauty_wellness") {
      searchTerms = ["beauty salon", "hairdresser", "spa", "cosmetics", "barber"];
    } else {
      searchTerms = [input.industryKey.replace(/_/g, " "), "store", "company"];
    }

    if (input.keywords && Array.isArray(input.keywords) && input.keywords.length > 0) {
      searchTerms = [...input.keywords, ...searchTerms];
    }

    // 2. High-Speed Multi-Term Live Harvest via Nominatim OpenStreetMap
    const collectedResults = new Map<string, ProviderBusinessResult>();

    try {
      const perTermLimit = Math.max(5, Math.ceil(limit / Math.min(searchTerms.length, 5)));
      const termsToQuery = searchTerms.slice(0, 5);

      for (const term of termsToQuery) {
        if (collectedResults.size >= limit) break;

        let queryLocation = "";
        if (cityClean && cityClean !== "All" && input.countryName && input.countryName !== "Worldwide") {
          queryLocation = `${term} in ${cityClean}, ${input.countryName}`;
        } else if (cityClean && cityClean !== "All") {
          queryLocation = `${term} in ${cityClean}`;
        } else if (input.countryName && input.countryName !== "Worldwide") {
          queryLocation = `${term} in ${input.countryName}`;
        } else {
          queryLocation = `${term}`;
        }

        try {
          const nominatimUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
            queryLocation
          )}&format=json&addressdetails=1&extratags=1&limit=${perTermLimit}`;

          const res = await fetch(nominatimUrl, {
            headers: {
              "User-Agent": COMPLIANT_USER_AGENT,
              Accept: "application/json",
            },
            signal: AbortSignal.timeout(6000),
          });

          if (res.ok) {
            const data: any[] = await res.json();
            if (Array.isArray(data)) {
              for (const place of data) {
                const externalId = `nominatim-${place.osm_type || "node"}-${place.osm_id || place.place_id}`;
                if (!collectedResults.has(externalId)) {
                  const mapped = this.mapNominatimPlaceToLead(place, input, cityClean);
                  if (mapped.name && mapped.name !== "کسب‌وکار نامشخص" && mapped.name.length > 1) {
                    collectedResults.set(externalId, mapped);
                  }
                }
              }
            }
          }
        } catch {
          // Continue to next term on timeout/network glitch
        }

        // Polite rate delay (300ms) to comply with Nominatim policy
        if (collectedResults.size < limit) {
          await new Promise((r) => setTimeout(r, 300));
        }
      }

      if (collectedResults.size >= 1) {
        logger.info(`[Nominatim] Successfully harvested ${collectedResults.size} live businesses`);
        return Array.from(collectedResults.values()).slice(0, limit);
      }
    } catch (nomErr: any) {
      logger.warn(`Nominatim multi-harvest failed: ${nomErr.message}`);
    }

    // 3. Fallback to Overpass API with pre-indexed or dynamic coordinates
    let geo = CITY_COORDINATES[cityKey];
    if (geo) {
      const broadClauses = isAllIndustries
        ? `
          node["shop"]["name"](around:${geo.radius}, ${geo.lat}, ${geo.lon});
          node["craft"]["name"](around:${geo.radius}, ${geo.lat}, ${geo.lon});
          node["office"]["name"](around:${geo.radius}, ${geo.lat}, ${geo.lon});
          node["amenity"~"restaurant|hotel|cafe|clinic"]["name"](around:${geo.radius}, ${geo.lat}, ${geo.lon});
        `
        : `
          node["shop"~"${searchTerms[0]}"]["name"](around:${geo.radius}, ${geo.lat}, ${geo.lon});
          node["amenity"~"${searchTerms[0]}"]["name"](around:${geo.radius}, ${geo.lat}, ${geo.lon});
        `;

      const fastQuery = `
        [out:json][timeout:15];
        (
          ${broadClauses}
        );
        out center ${limit};
      `.trim();

      for (const endpoint of OVERPASS_MIRRORS) {
        try {
          const response = await fetch(endpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/x-www-form-urlencoded",
              "User-Agent": COMPLIANT_USER_AGENT,
              Accept: "*/*",
            },
            body: `data=${encodeURIComponent(fastQuery)}`,
            signal: AbortSignal.timeout(10000),
          });

          if (!response.ok) continue;

          const data = await response.json();
          const elements: any[] = data.elements || [];

          if (elements.length > 0) {
            logger.info(`[Overpass] Found ${elements.length} real businesses via ${endpoint}`);
            for (const el of elements) {
              if (el.tags && el.tags.name && el.tags.name.trim().length > 1) {
                const lead = this.mapOsmElementToLead(el, input, cityClean);
                collectedResults.set(lead.externalId, lead);
              }
            }
            if (collectedResults.size > 0) {
              return Array.from(collectedResults.values()).slice(0, limit);
            }
          }
        } catch (err: any) {
          logger.warn(`Overpass mirror ${endpoint} failed: ${err.message}`);
        }
      }
    }

    if (collectedResults.size > 0) {
      return Array.from(collectedResults.values()).slice(0, limit);
    }

    // STRICT NO FAKE DATA: Throw descriptive error if live network fails
    throw new Error(
      `امکان استخراج زنده داده‌ها از سرورهای OpenStreetMap فراهم نشد (اختلال یا تاخیر شبکه/VPN). لطفاً اتصال اینترنت یا سرور VPN خود را بررسی نموده و مجدداً تلاش کنید.`
    );
  }

  private mapOsmElementToLead(el: any, input: BusinessSearchInput, city: string): ProviderBusinessResult {
    const tags = el.tags || {};
    const street = [tags["addr:street"], tags["addr:housenumber"]].filter(Boolean).join(" ");
    const fullAddress = [street, tags["addr:postcode"], tags["addr:city"] || city].filter(Boolean).join(", ");

    const websiteUrl =
      tags.website ||
      tags["contact:website"] ||
      tags.url ||
      tags["contact:url"] ||
      null;

    const phone =
      tags.phone ||
      tags["contact:phone"] ||
      tags["contact:mobile"] ||
      null;

    const email =
      tags.email ||
      tags["contact:email"] ||
      null;

    // Extract Social Media & WhatsApp
    let instagram =
      tags["contact:instagram"] ||
      tags.instagram ||
      tags["social:instagram"] ||
      null;
    if (instagram && !instagram.startsWith("http")) {
      instagram = `https://instagram.com/${instagram.replace(/^@/, "")}`;
    }

    let facebook =
      tags["contact:facebook"] ||
      tags.facebook ||
      tags["social:facebook"] ||
      null;
    if (facebook && !facebook.startsWith("http")) {
      facebook = `https://facebook.com/${facebook}`;
    }

    let whatsapp =
      tags["contact:whatsapp"] ||
      tags.whatsapp ||
      tags["social:whatsapp"] ||
      null;
    if (whatsapp && (whatsapp.includes("wa.me") || whatsapp.includes("api.whatsapp.com"))) {
      const match = whatsapp.match(/(?:wa\.me\/|phone=)([0-9+]+)/i);
      if (match) whatsapp = match[1];
    }

    // Clean exact business name
    const exactName = (tags.name || tags.official_name || tags.brand || "کسب‌وکار نامشخص").trim();

    return {
      providerId: this.id,
      externalId: `osm-${el.type}-${el.id}`,
      name: exactName,
      category: tags.shop || tags.craft || tags.office || tags.amenity || tags.industrial || input.industryKey,
      countryCode: input.countryCode,
      countryName: input.countryName,
      city: tags["addr:city"] || city,
      address: fullAddress || undefined,
      websiteUrl,
      phone,
      email,
      instagramUrl: instagram,
      facebookUrl: facebook,
      whatsappPhone: whatsapp,
      latitude: el.lat || el.center?.lat || null,
      longitude: el.lon || el.center?.lon || null,
      retrievedAt: new Date(),
      fieldProvenance: {
        name: "osm.tags.name",
        websiteUrl: websiteUrl ? "osm.tags.website" : undefined,
        phone: phone ? "osm.tags.phone" : undefined,
        email: email ? "osm.tags.email" : undefined,
        instagramUrl: instagram ? "osm.tags.instagram" : undefined,
        facebookUrl: facebook ? "osm.tags.facebook" : undefined,
        whatsappPhone: whatsapp ? "osm.tags.whatsapp" : undefined,
      },
      rawMetadata: tags,
    };
  }

  private mapNominatimPlaceToLead(place: any, input: BusinessSearchInput, city: string): ProviderBusinessResult {
    const extra = place.extratags || {};
    const addr = place.address || {};
    const street = [addr.road, addr.house_number].filter(Boolean).join(" ");
    const fullAddress = [street, addr.postcode, addr.city || addr.town || addr.municipality || city].filter(Boolean).join(", ");

    const websiteUrl =
      extra.website ||
      extra["contact:website"] ||
      extra.url ||
      null;

    const phone =
      extra.phone ||
      extra["contact:phone"] ||
      extra["contact:mobile"] ||
      null;

    const email =
      extra.email ||
      extra["contact:email"] ||
      null;

    let instagram = extra["contact:instagram"] || extra.instagram || extra["social:instagram"] || null;
    if (instagram && !instagram.startsWith("http")) {
      instagram = `https://instagram.com/${instagram.replace(/^@/, "")}`;
    }

    let facebook = extra["contact:facebook"] || extra.facebook || extra["social:facebook"] || null;
    if (facebook && !facebook.startsWith("http")) {
      facebook = `https://facebook.com/${facebook}`;
    }

    let whatsapp = extra["contact:whatsapp"] || extra.whatsapp || extra["social:whatsapp"] || null;
    if (whatsapp && (whatsapp.includes("wa.me") || whatsapp.includes("api.whatsapp.com"))) {
      const match = whatsapp.match(/(?:wa\.me\/|phone=)([0-9+]+)/i);
      if (match) whatsapp = match[1];
    }

    // Clean exact business name from Nominatim (e.g. "Hotel Berlin" instead of full road, state, country)
    let cleanName = place.name;
    if (!cleanName && place.display_name) {
      cleanName = place.display_name.split(",")[0].trim();
    }

    return {
      providerId: this.id,
      externalId: `nominatim-${place.osm_type || "node"}-${place.osm_id || place.place_id}`,
      name: (cleanName || "کسب‌وکار نامشخص").trim(),
      category: place.type || extra.shop || extra.craft || extra.amenity || input.industryKey,
      countryCode: input.countryCode,
      countryName: input.countryName,
      city: addr.city || addr.town || addr.municipality || city,
      address: fullAddress || undefined,
      websiteUrl,
      phone,
      email,
      instagramUrl: instagram,
      facebookUrl: facebook,
      whatsappPhone: whatsapp,
      latitude: place.lat ? parseFloat(place.lat) : null,
      longitude: place.lon ? parseFloat(place.lon) : null,
      retrievedAt: new Date(),
      fieldProvenance: {
        name: "nominatim.display_name",
        websiteUrl: websiteUrl ? "nominatim.extratags.website" : undefined,
        phone: phone ? "nominatim.extratags.phone" : undefined,
        email: email ? "nominatim.extratags.email" : undefined,
        instagramUrl: instagram ? "nominatim.extratags.instagram" : undefined,
        facebookUrl: facebook ? "nominatim.extratags.facebook" : undefined,
        whatsappPhone: whatsapp ? "nominatim.extratags.whatsapp" : undefined,
      },
      rawMetadata: { ...place, provider: "nominatim" },
    };
  }
}
