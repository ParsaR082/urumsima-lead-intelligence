import { BusinessProviderAdapter } from "./base";
import { ProviderSearchOptions, NormalizedBusinessResult, SourceHealthCheckResult } from "../types";
import { testSourceConnection } from "../health";
import logger from "@/lib/logger";

export class SecEdgarBusinessAdapter implements BusinessProviderAdapter {
  id = "BIZ-F04";
  displayName = "SEC EDGAR (United States)";
  domain = "business" as const;

  isConfigured(): boolean {
    return true;
  }

  async testConnection(): Promise<SourceHealthCheckResult> {
    return testSourceConnection(this.id);
  }

  async search(options: ProviderSearchOptions): Promise<NormalizedBusinessResult[]> {
    const limit = Math.min(options.limit || 10, 30);
    const userAgent = process.env.SEC_EDGAR_USER_AGENT || "UrumSimaOpportunityLead contact@urumsima.local";

    try {
      const res = await fetch("https://www.sec.gov/files/company_tickers.json", {
        headers: {
          "User-Agent": userAgent,
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(8000),
      });

      if (!res.ok) {
        throw new Error(`SEC EDGAR returned HTTP ${res.status}`);
      }

      const raw = await res.json();
      const entries = Object.values(raw).slice(0, limit);

      const results: NormalizedBusinessResult[] = entries.map((entry: any) => {
        const cik = String(entry.cik_str).padStart(10, "0");
        return {
          sourceId: this.id,
          externalId: `sec-${cik}`,
          name: entry.title,
          category: "Public Company (US)",
          countryCode: "US",
          countryName: "United States",
          provenance: {
            name: "sec.company_tickers.title",
          },
          rawMetadata: {
            ticker: entry.ticker,
            cik,
          },
        };
      });

      logger.info(`[BIZ-F04] Discovered ${results.length} companies from SEC EDGAR`);
      return results;
    } catch (err: any) {
      logger.warn(`[BIZ-F04] SEC EDGAR search failed: ${err.message}`);
      return [];
    }
  }
}

