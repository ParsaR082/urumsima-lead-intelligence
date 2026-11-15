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

const COMPLIANT_UA = "UrumSima-Opportunity-Intelligence/2.0 (contact: info@urumsima.com)";

export class ArbeitnowProjectAdapter extends BaseProjectAdapter {
  sourceKey = "arbeitnow-projects";
  sourceName = "Arbeitnow European Tech & Contract Opportunities";
  category: SourceCategory = "JOB_BOARD";
  capabilities: SourceCapabilities = {
    hasPagination: true,
    hasTimestamps: true,
    supportsIncremental: true,
    accessMethod: "API",
    countryCoverage: ["DE", "EU", "GB", "GLOBAL"],
    supportedLanguages: ["en", "de"],
    rateLimitRpm: 20,
    recommendedPollIntervalSeconds: 300,
    requiresAuth: false,
    termsNotes: "Official free public API provided by Arbeitnow.com.",
  };

  async checkHealth(): Promise<SourceHealthResult> {
    const start = Date.now();
    try {
      const res = await fetch("https://www.arbeitnow.com/api/job-board-api?page=1", {
        headers: { "User-Agent": COMPLIANT_UA, Accept: "application/json" },
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) {
        return {
          status: "DEGRADED",
          message: `Arbeitnow responded with HTTP ${res.status}`,
          latencyMs: Date.now() - start,
        };
      }
      return {
        status: "HEALTHY",
        message: "Arbeitnow API operational",
        latencyMs: Date.now() - start,
      };
    } catch (err: any) {
      return {
        status: "ERROR",
        message: `Arbeitnow health check failed: ${err.message}`,
        latencyMs: Date.now() - start,
      };
    }
  }

  async fetchLatest(options: FetchOptions): Promise<SourceFetchResult> {
    const page = options.cursor ? parseInt(options.cursor, 10) : 1;
    const url = `https://www.arbeitnow.com/api/job-board-api?page=${page}`;

    try {
      const res = await fetch(url, {
        headers: { "User-Agent": COMPLIANT_UA, Accept: "application/json" },
        signal: AbortSignal.timeout(10000),
      });

      if (!res.ok) {
        throw new Error(`Arbeitnow API HTTP error ${res.status}`);
      }

      const json = await res.json();
      const rawJobs: any[] = json.data || [];
      const limit = options.limit || 25;
      const targetJobs = rawJobs.slice(0, limit);

      const listings: RawDiscoveredListing[] = targetJobs.map((job: any) => ({
        sourceKey: this.sourceKey,
        externalId: String(job.slug || job.id || Math.random().toString()),
        originalUrl: job.url,
        canonicalUrl: job.url,
        originalTitle: this.sanitizeText(job.title),
        originalDescription: this.sanitizeText(job.description),
        originalLanguage: job.title?.match(/[äöüßÄÖÜ]/) ? "de" : "en",
        countryCode: job.location?.toLowerCase().includes("germany") || job.location?.toLowerCase().includes("berlin") || job.location?.toLowerCase().includes("munich") ? "DE" : "EU",
        city: job.location || undefined,
        clientRaw: {
          companyName: job.company_name,
        },
        publishedAt: job.created_at ? new Date(job.created_at * 1000) : undefined,
        rawMetadata: {
          jobTypes: job.job_types || [],
          tags: job.tags || [],
          remote: job.remote,
        },
      }));

      const nextCursor = json.links?.next ? String(page + 1) : undefined;

      return {
        listings,
        nextCursor,
        hasMore: !!nextCursor,
        fetchedCount: listings.length,
      };
    } catch (err: any) {
      logger.error(`[ArbeitnowAdapter] Fetch failed: ${err.message}`);
      throw err;
    }
  }

  async normalizeListing(raw: RawDiscoveredListing): Promise<NormalizedProjectListing> {
    const jobTypes = Array.isArray(raw.rawMetadata?.jobTypes) ? raw.rawMetadata.jobTypes : [];
    const isExplicitContract = jobTypes.some((t: string) =>
      t.toLowerCase().includes("contract") ||
      t.toLowerCase().includes("freelance") ||
      t.toLowerCase().includes("projekt")
    );

    const text = `${raw.originalTitle} ${raw.originalDescription || ""}`.toLowerCase();
    const hasGermanEmployment =
      /\b(m\/w\/d|m\/f\/d|w\/m\/d|m\/w\/x|f\/m\/d|gn)\b/i.test(text) ||
      /\b(festanstellung|vollzeit|teilzeit|unbefristet|stellenangebot|stellenanzeige|wir suchen|arbeitgeber|jahresgehalt|urlaubstage)\b/i.test(text);

    // Arbeitnow is primarily a German/EU tech job board. Default to employment unless explicitly contract without employment terms.
    const isEmploymentSignal = !isExplicitContract || hasGermanEmployment;

    return {
      sourceKey: this.sourceKey,
      externalId: raw.externalId,
      originalUrl: raw.originalUrl,
      canonicalUrl: raw.canonicalUrl || raw.originalUrl,
      originalTitle: raw.originalTitle,
      originalDescription: raw.originalDescription,
      originalLanguage: raw.originalLanguage || "en",
      countryCode: raw.countryCode || "DE",
      countryName: raw.countryCode === "DE" ? "Germany" : "European Union",
      city: raw.city,
      budgetType: "NOT_DISCLOSED",
      budgetCurrency: "EUR",
      clientDisplayName: raw.clientRaw?.companyName,
      clientLocation: raw.city,
      clientVerified: true,
      publishedAt: raw.publishedAt,
      requiredSkills: Array.isArray(raw.rawMetadata?.tags) ? raw.rawMetadata.tags : [],
      isEmploymentSignal,
      rawMetadata: raw.rawMetadata || {},
    };
  }
}

