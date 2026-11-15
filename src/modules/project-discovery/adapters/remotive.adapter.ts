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

export class RemotiveProjectAdapter extends BaseProjectAdapter {
  sourceKey = "remotive-projects";
  sourceName = "Remotive Public Projects & Contracts";
  category: SourceCategory = "JOB_BOARD";
  capabilities: SourceCapabilities = {
    hasPagination: false,
    hasTimestamps: true,
    supportsIncremental: true,
    accessMethod: "API",
    countryCoverage: ["GLOBAL", "US", "EU", "GB", "CA"],
    supportedLanguages: ["en"],
    rateLimitRpm: 15,
    recommendedPollIntervalSeconds: 300,
    requiresAuth: false,
    termsNotes: "Official free public API provided by Remotive.com for remote tech roles.",
  };

  async checkHealth(): Promise<SourceHealthResult> {
    const start = Date.now();
    try {
      const res = await fetch("https://remotive.com/api/remote-jobs?limit=1", {
        headers: { "User-Agent": COMPLIANT_UA, Accept: "application/json" },
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) {
        return {
          status: "DEGRADED",
          message: `Remotive API responded with HTTP ${res.status}`,
          latencyMs: Date.now() - start,
        };
      }
      return {
        status: "HEALTHY",
        message: "Remotive API operational",
        latencyMs: Date.now() - start,
      };
    } catch (err: any) {
      return {
        status: "ERROR",
        message: `Remotive health check failed: ${err.message}`,
        latencyMs: Date.now() - start,
      };
    }
  }

  async fetchLatest(options: FetchOptions): Promise<SourceFetchResult> {
    const limit = Math.min(options.limit || 25, 50);
    const url = `https://remotive.com/api/remote-jobs?category=software-dev&limit=${limit}`;

    try {
      const res = await fetch(url, {
        headers: { "User-Agent": COMPLIANT_UA, Accept: "application/json" },
        signal: AbortSignal.timeout(10000),
      });

      if (!res.ok) {
        throw new Error(`Remotive API HTTP error ${res.status}`);
      }

      const data = await res.json();
      const rawJobs: any[] = data.jobs || [];

      const listings: RawDiscoveredListing[] = rawJobs.map((job: any) => ({
        sourceKey: this.sourceKey,
        externalId: String(job.id),
        originalUrl: job.url,
        canonicalUrl: job.url,
        originalTitle: this.sanitizeText(job.title),
        originalDescription: this.sanitizeText(job.description),
        originalLanguage: "en",
        countryCode: job.candidate_required_location?.toLowerCase().includes("us") ? "US" : "GLOBAL",
        city: job.candidate_required_location || undefined,
        budgetRaw: job.salary || undefined,
        clientRaw: {
          companyName: job.company_name,
          companyLogo: job.company_logo,
        },
        publishedAt: job.publication_date ? new Date(job.publication_date) : undefined,
        rawMetadata: {
          jobType: job.job_type,
          tags: job.tags || [],
          category: job.category,
        },
      }));

      return {
        listings,
        hasMore: false,
        fetchedCount: listings.length,
      };
    } catch (err: any) {
      logger.error(`[RemotiveAdapter] Fetch failed: ${err.message}`);
      throw err;
    }
  }

  async normalizeListing(raw: RawDiscoveredListing): Promise<NormalizedProjectListing> {
    const jobTypeStr = String(raw.rawMetadata?.jobType || "").toLowerCase();
    const isExplicitContract =
      jobTypeStr.includes("contract") ||
      jobTypeStr.includes("freelance");
    const text = `${raw.originalTitle} ${raw.originalDescription || ""}`.toLowerCase();
    const hasEmploymentTerms =
      /\b(full-time|full time|permanent|annual salary|base salary|401k|401\(k\)|health insurance|benefits|pto|paid time off|join our team|we are hiring|we're hiring)\b/i.test(text);
    const isEmploymentSignal = !isExplicitContract || hasEmploymentTerms;

    let budgetMin: number | undefined;
    let budgetMax: number | undefined;
    let currency = "USD";

    if (raw.budgetRaw) {
      if (raw.budgetRaw.includes("€")) currency = "EUR";
      if (raw.budgetRaw.includes("£")) currency = "GBP";

      const numbers = raw.budgetRaw.match(/\d+[\d,]*/g);
      if (numbers && numbers.length > 0) {
        const parsed = numbers.map((n) => parseFloat(n.replace(/,/g, ""))).filter((n) => !isNaN(n) && n > 0);
        if (parsed.length === 1) {
          budgetMin = parsed[0];
          budgetMax = parsed[0];
        } else if (parsed.length >= 2) {
          budgetMin = Math.min(...parsed);
          budgetMax = Math.max(...parsed);
        }
      }
    }

    return {
      sourceKey: this.sourceKey,
      externalId: raw.externalId,
      originalUrl: raw.originalUrl,
      canonicalUrl: raw.canonicalUrl || raw.originalUrl,
      originalTitle: raw.originalTitle,
      originalDescription: raw.originalDescription,
      originalLanguage: raw.originalLanguage || "en",
      countryCode: raw.countryCode || "GLOBAL",
      countryName: raw.countryCode === "US" ? "United States" : "Worldwide",
      city: raw.city,
      budgetType: budgetMin || budgetMax ? "RANGE" : "NOT_DISCLOSED",
      budgetAmount: budgetMax || budgetMin,
      budgetMin,
      budgetMax,
      budgetCurrency: currency,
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

