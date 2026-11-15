import { BaseProjectAdapter } from "./base.adapter";
import {
  FetchOptions,
  NormalizedProjectListing,
  RawDiscoveredListing,
  SourceCapabilities,
  SourceCategory,
  SourceFetchResult,
  SourceHealthResult,
} from "../domain/types";
import logger from "@/lib/logger";

const COMPLIANT_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

export class WorkingNomadsProjectAdapter extends BaseProjectAdapter {
  sourceKey = "workingnomads-projects";
  sourceName = "Working Nomads Remote Development & Tech Contracts";
  category: SourceCategory = "JOB_BOARD";
  capabilities: SourceCapabilities = {
    hasPagination: false,
    hasTimestamps: true,
    supportsIncremental: true,
    accessMethod: "API",
    countryCoverage: ["GLOBAL", "US", "EU", "GB"],
    supportedLanguages: ["en"],
    rateLimitRpm: 15,
    recommendedPollIntervalSeconds: 600,
    requiresAuth: false,
    termsNotes: "Official exposed public API provided by WorkingNomads.com for remote tech roles.",
  };

  async checkHealth(): Promise<SourceHealthResult> {
    const start = Date.now();
    try {
      const res = await fetch("https://www.workingnomads.com/api/exposed_jobs/", {
        headers: {
          "User-Agent": COMPLIANT_UA,
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(6000),
      });

      if (!res.ok) {
        return {
          status: "DEGRADED",
          message: `Working Nomads API responded with HTTP ${res.status}`,
          latencyMs: Date.now() - start,
        };
      }

      const json = await res.json();
      if (!Array.isArray(json)) {
        return {
          status: "DEGRADED",
          message: "Working Nomads API returned non-array response structure",
          latencyMs: Date.now() - start,
        };
      }

      return {
        status: "HEALTHY",
        message: "Working Nomads API operational",
        latencyMs: Date.now() - start,
      };
    } catch (err: any) {
      return {
        status: "ERROR",
        message: `Working Nomads health check failed: ${err.message}`,
        latencyMs: Date.now() - start,
      };
    }
  }

  async fetchLatest(options: FetchOptions): Promise<SourceFetchResult> {
    const limit = Math.min(options.limit || 20, 50);
    const url = "https://www.workingnomads.com/api/exposed_jobs/";

    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": COMPLIANT_UA,
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(10000),
      });

      if (!res.ok) {
        throw new Error(`Working Nomads API HTTP error ${res.status}`);
      }

      const rawJobs: any[] = await res.json();
      if (!Array.isArray(rawJobs)) {
        throw new Error("Invalid Working Nomads API response format");
      }

      // Filter for development / tech jobs
      const devJobs = rawJobs
        .filter((j: any) => {
          const cat = (j.category_name || "").toLowerCase();
          const title = (j.title || "").toLowerCase();
          return (
            cat.includes("dev") ||
            cat.includes("tech") ||
            cat.includes("design") ||
            title.includes("developer") ||
            title.includes("engineer") ||
            title.includes("design") ||
            title.includes("wordpress") ||
            title.includes("web")
          );
        })
        .slice(0, limit);

      const listings: RawDiscoveredListing[] = devJobs.map((j: any) => {
        const tags = typeof j.tags === "string" ? j.tags.split(",").map((t: string) => t.trim()).filter(Boolean) : [];
        const fallbackId = j.url ? j.url.split("/").filter(Boolean).pop() : undefined;
        return {
          sourceKey: this.sourceKey,
          externalId: String(j.id || j.pub_id || fallbackId || "wn-job"),
          originalUrl: j.url || `https://www.workingnomads.com/jobs?job_id=${j.id}`,
          canonicalUrl: j.url || `https://www.workingnomads.com/jobs?job_id=${j.id}`,
          originalTitle: this.sanitizeText(j.title),
          originalDescription: this.sanitizeText(j.description || j.instructions || j.title),
          originalLanguage: "en",
          countryCode: "GLOBAL",
          clientRaw: {
            companyName: j.company_name,
          },
          publishedAt: j.pub_date ? new Date(j.pub_date) : new Date(),
          rawMetadata: {
            categoryName: j.category_name,
            tags,
            applyUrl: j.apply_url,
          },
        };
      });

      return {
        listings,
        hasMore: false,
        fetchedCount: listings.length,
      };
    } catch (err: any) {
      logger.error(`[WorkingNomadsAdapter] Fetch failed: ${err.message}`);
      throw err;
    }
  }

  async normalizeListing(raw: RawDiscoveredListing): Promise<NormalizedProjectListing> {
    const text = `${raw.originalTitle} ${raw.originalDescription || ""}`.toLowerCase();
    const isExplicitContract =
      /\b(contractor|freelance|b2b contract|c2c|1099|hourly contract)\b/i.test(text);
    const hasEmploymentTerms =
      /\b(full-time|full time|permanent|annual salary|base salary|401k|401\(k\)|health insurance|benefits|pto|paid time off|join our team|we are hiring|we're hiring)\b/i.test(text);
    const isEmploymentSignal = !isExplicitContract || hasEmploymentTerms;

    const tags: string[] = Array.isArray(raw.rawMetadata?.tags) ? raw.rawMetadata.tags : [];

    return {
      sourceKey: this.sourceKey,
      externalId: raw.externalId,
      originalUrl: raw.originalUrl,
      canonicalUrl: raw.canonicalUrl || raw.originalUrl,
      originalTitle: raw.originalTitle,
      originalDescription: raw.originalDescription,
      originalLanguage: raw.originalLanguage || "en",
      countryCode: raw.countryCode || "GLOBAL",
      countryName: "Worldwide (Remote)",
      budgetType: "NOT_DISCLOSED",
      budgetCurrency: "USD",
      clientDisplayName: raw.clientRaw?.companyName || "Tech Client",
      clientLocation: "Worldwide",
      clientVerified: true,
      publishedAt: raw.publishedAt,
      requiredSkills: tags,
      isEmploymentSignal,
      rawMetadata: raw.rawMetadata || {},
    };
  }
}

