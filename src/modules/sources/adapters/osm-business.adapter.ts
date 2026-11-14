import { BusinessProviderAdapter } from "./base";
import { ProviderSearchOptions, NormalizedBusinessResult, SourceHealthCheckResult } from "../types";
import { testSourceConnection } from "../health";
import { validateGermanGeography, GeographicValidationResult } from "../../geo/germany-boundary";
import logger from "@/lib/logger";

const COMPLIANT_UA =
  "UrumSima-Opportunity-Intelligence/2.0 (contact: info@urumsima.com)";

export class OsmBusinessAdapter implements BusinessProviderAdapter {
  id = "BIZ-F01";
  displayName = "OpenStreetMap (Nominatim & Overpass Fallback)";
  domain = "business" as const;

  isConfigured(): boolean {
    return true;
  }

  async testConnection(): Promise<SourceHealthCheckResult> {
    return testSourceConnection(this.id);
  }

  async search(options: ProviderSearchOptions): Promise<NormalizedBusinessResult[]> {
    const limit = Math.min(options.limit || 25, 100);
    const countryName = options.countryName || (options.countryCode !== "GLOBAL" ? options.countryCode : "") || "";
    const city = options.city && options.city !== "All" ? options.city : "";

    // Multi-term category expansion
    let searchTerms = ["store", "boutique", "hotel", "restaurant", "salon", "company", "agency", "clinic", "bakery", "cafe"];
    if (options.countryCode === "DE") {
      // Add German high-yield terms for Germany searches
      searchTerms = ["hotel", "restaurant", "bäckerei", "boutique", "cafe", "geschäft", "salon", "praxis", "agentur"];
    }
    if (options.industryKey && options.industryKey !== "all_industries") {
      const cleanKey = options.industryKey.replace(/_/g, " ");
      searchTerms = [cleanKey, ...searchTerms.slice(0, 3)];
    }
    if (options.keywords && options.keywords.length > 0) {
      searchTerms = [...options.keywords, ...searchTerms];
    }

    const results = new Map<string, NormalizedBusinessResult>();
    const termsToQuery = searchTerms.slice(0, 6);
    const perTermLimit = Math.max(5, Math.ceil(limit / termsToQuery.length));
    const requestDelayMs = Number(process.env.OSM_REQUEST_DELAY_MS) || 500;

    for (const term of termsToQuery) {
      if (results.size >= limit) break;

      let queryStr = term;
      if (city) {
        queryStr = `${term} ${city}`;
      } else if (countryName && countryName !== "Worldwide") {
        queryStr = `${term} ${countryName}`;
      } else {
        queryStr = `${term}`;
      }

      let nominatimUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
        queryStr
      )}&format=json&addressdetails=1&extratags=1&limit=${perTermLimit}`;

      if (options.countryCode && options.countryCode !== "GLOBAL") {
        nominatimUrl += `&countrycodes=${encodeURIComponent(options.countryCode.toLowerCase())}`;
      }

      // Retry loop with exponential backoff
      const maxRetries = 2;
      let lastError: Error | null = null;
      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
          const res = await fetch(nominatimUrl, {
            headers: {
              "User-Agent": COMPLIANT_UA,
              Accept: "application/json",
            },
            signal: AbortSignal.timeout(6000),
          });

          if (res.status === 429 || res.status === 503) {
            const backoffMs = attempt * 1000;
            logger.warn(`[BIZ-F01] Nominatim returned HTTP ${res.status}. Backing off for ${backoffMs}ms (attempt ${attempt}/${maxRetries})...`);
            await new Promise((r) => setTimeout(r, backoffMs));
            continue;
          }

          if (res.ok) {
            const items: any[] = await res.json();
            if (Array.isArray(items)) {
              for (const place of items) {
                // Strict geographic boundary & country enforcement
                if (!this.isValidGeographicResult(place, options)) {
                  logger.debug(`[BIZ-F01] Dropping out-of-boundary place: "${place.name || place.display_name}" (country: ${place.address?.country_code})`);
                  continue;
                }

                const externalId = `osm-${place.osm_type || "node"}-${place.osm_id || place.place_id}`;
                if (!results.has(externalId)) {
                  const mapped = this.mapPlaceToNormalizedBusiness(place, options);
                  if (mapped.name && mapped.name.length > 1) {
                    results.set(externalId, mapped);
                  }
                }
              }
            }
            lastError = null;
            break; // Success, exit retry loop
          } else {
            const statusErr = new Error(`HTTP ${res.status}: ${res.statusText}`);
            lastError = statusErr;
            logger.warn(`[BIZ-F01] Term search "${term}" HTTP ${res.status}: ${res.statusText}`);
            break;
          }
        } catch (err: any) {
          lastError = err;
          if (attempt === maxRetries) {
            logger.warn(`[BIZ-F01] Term search "${term}" failed after ${maxRetries} attempts: ${err.message}`);
          } else {
            await new Promise((r) => setTimeout(r, 500));
          }
        }
      }

      // Respect OSM usage guidelines: polite rate delay between consecutive queries
      if (results.size < limit) {
        await new Promise((r) => setTimeout(r, requestDelayMs));
      }
    }

    const output = Array.from(results.values()).slice(0, limit);
    logger.info(`[BIZ-F01] Discovered ${output.length} businesses from OpenStreetMap Nominatim`);
    return output;
  }

  /**
   * Enforces strict geographic country code and boundary limits
   */
  public isValidGeographicResult(place: any, options: ProviderSearchOptions): boolean {
    const addr = place.address || {};
    const countryCode = (addr.country_code || "").toUpperCase();

    // 1. Country Code Match if specified
    if (options.countryCode && options.countryCode !== "GLOBAL") {
      const targetCountry = options.countryCode.toUpperCase();
      if (countryCode && countryCode !== targetCountry) {
        return false;
      }
    }

    // 2. Authoritative Germany Boundary Polygon & Sanity Check
    if (options.countryCode === "DE" || countryCode === "DE") {
      const geoCheck = validateGermanGeography({
        lat: place.lat,
        lon: place.lon,
        countryCode: addr.country_code,
        countryName: addr.country,
        city: addr.city || addr.town || addr.municipality,
        address: place.display_name,
        postalCode: addr.postcode,
      });

      if (!geoCheck.isValid) {
        logger.debug(
          `[BIZ-F01] Dropped place failing authoritative German boundary validation: "${place.name || place.display_name}" (${geoCheck.evidence})`
        );
        return false;
      }
    }

    return true;
  }

  private mapPlaceToNormalizedBusiness(place: any, options: ProviderSearchOptions): NormalizedBusinessResult {
    const extra = place.extratags || {};
    const addr = place.address || {};
    const street = [addr.road, addr.house_number].filter(Boolean).join(" ");
    const cityName = addr.city || addr.town || addr.municipality || options.city || "";
    const fullAddress = [street, addr.postcode, cityName, addr.country || options.countryName].filter(Boolean).join(", ");

    const websiteUrl = extra.website || extra["contact:website"] || extra.url || null;
    const phone = extra.phone || extra["contact:phone"] || extra["contact:mobile"] || addr.phone || null;
    const email = extra.email || extra["contact:email"] || null;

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

    let cleanName = place.name;
    if (!cleanName && place.display_name) {
      cleanName = place.display_name.split(",")[0].trim();
    }

    const countryCode = (addr.country_code ? addr.country_code.toUpperCase() : options.countryCode) || "GLOBAL";

    return {
      sourceId: this.id,
      externalId: `osm-${place.osm_type || "node"}-${place.osm_id || place.place_id}`,
      name: (cleanName || "کسب‌وکار نامشخص").trim(),
      category: place.type || extra.shop || extra.craft || extra.amenity || options.industryKey || "General Business",
      countryCode,
      countryName: addr.country || options.countryName || countryCode,
      city: cityName,
      address: fullAddress || undefined,
      websiteUrl,
      phone,
      email,
      instagramUrl: instagram,
      facebookUrl: facebook,
      whatsappPhone: whatsapp,
      latitude: place.lat ? parseFloat(place.lat) : null,
      longitude: place.lon ? parseFloat(place.lon) : null,
      provenance: {
        name: "nominatim.display_name",
        websiteUrl: websiteUrl ? "nominatim.extratags.website" : "none",
        phone: phone ? "nominatim.extratags.phone" : "none",
        email: email ? "nominatim.extratags.email" : "none",
        instagramUrl: instagram ? "nominatim.extratags.instagram" : "none",
        facebookUrl: facebook ? "nominatim.extratags.facebook" : "none",
        whatsappPhone: whatsapp ? "nominatim.extratags.whatsapp" : "none",
      },
      rawMetadata: {
        osm_id: place.osm_id,
        osm_type: place.osm_type,
        category: place.class,
        type: place.type,
        geographicValidation: validateGermanGeography({
          lat: place.lat,
          lon: place.lon,
          countryCode: addr.country_code,
          countryName: addr.country,
          city: cityName,
          address: fullAddress,
          postalCode: addr.postcode,
        }),
      },
    };
  }
}

