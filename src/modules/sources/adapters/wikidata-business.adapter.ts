import { BusinessProviderAdapter } from "./base";
import { ProviderSearchOptions, NormalizedBusinessResult, SourceHealthCheckResult } from "../types";
import { testSourceConnection } from "../health";
import logger from "@/lib/logger";

export class WikidataBusinessAdapter implements BusinessProviderAdapter {
  id = "BIZ-F02";
  displayName = "Wikidata Query Service (SPARQL)";
  domain = "business" as const;

  isConfigured(): boolean {
    return true;
  }

  async testConnection(): Promise<SourceHealthCheckResult> {
    return testSourceConnection(this.id);
  }

  async search(options: ProviderSearchOptions): Promise<NormalizedBusinessResult[]> {
    const limit = Math.min(options.limit || 15, 50);

    // Bounded SPARQL query for enterprises with official websites
    const sparql = `
      SELECT ?item ?itemLabel ?website ?countryLabel ?inception WHERE {
        ?item wdt:P31/wdt:P279* wd:Q4830453.
        ?item wdt:P856 ?website.
        OPTIONAL { ?item wdt:P17 ?country. }
        OPTIONAL { ?item wdt:P571 ?inception. }
        SERVICE wikibase:label { bd:serviceParam wikibase:language "en,fa,de". }
      }
      LIMIT ${limit}
    `.trim();

    try {
      const url = `https://query.wikidata.org/sparql?query=${encodeURIComponent(sparql)}&format=json`;
      const res = await fetch(url, {
        headers: {
          "User-Agent": "UrumSimaOpportunityIntelligence/2.0 (info@urumsima.local)",
          Accept: "application/sparql-results+json",
        },
        signal: AbortSignal.timeout(8000),
      });

      if (!res.ok) {
        throw new Error(`Wikidata SPARQL returned HTTP ${res.status}`);
      }

      const data = await res.json();
      const bindings: any[] = data.results?.bindings || [];

      const results: NormalizedBusinessResult[] = [];
      for (const b of bindings) {
        const qid = b.item?.value?.split("/").pop() || Math.random().toString();
        const name = b.itemLabel?.value;
        const website = b.website?.value || null;
        const countryName = b.countryLabel?.value || options.countryName || "Worldwide";

        if (name && !name.startsWith("Q") && name.length > 1) {
          results.push({
            sourceId: this.id,
            externalId: `wikidata-${qid}`,
            name,
            category: "Enterprise / Organization",
            countryCode: options.countryCode || "GLOBAL",
            countryName,
            city: options.city || undefined,
            websiteUrl: website,
            provenance: {
              name: "wikidata.itemLabel",
              websiteUrl: website ? "wikidata.P856" : "none",
            },
            rawMetadata: { qid, inception: b.inception?.value },
          });
        }
      }

      logger.info(`[BIZ-F02] Discovered ${results.length} organizations from Wikidata`);
      return results;
    } catch (err: any) {
      logger.warn(`[BIZ-F02] Wikidata search failed: ${err.message}`);
      return [];
    }
  }
}

