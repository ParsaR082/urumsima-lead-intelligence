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

export class FreelancerProjectAdapter extends BaseProjectAdapter {
  sourceKey = "freelancer-projects";
  sourceName = "Freelancer.com Worldwide Active Projects";
  category: SourceCategory = "FREELANCE";
  capabilities: SourceCapabilities = {
    hasPagination: true,
    hasTimestamps: true,
    supportsIncremental: true,
    accessMethod: "API",
    countryCoverage: ["GLOBAL", "US", "EU", "GB", "CA", "AU", "DE"],
    supportedLanguages: ["en", "de", "es", "fr"],
    rateLimitRpm: 30,
    recommendedPollIntervalSeconds: 300,
    requiresAuth: false,
    termsNotes: "Official public active projects API endpoint from Freelancer.com developer portal.",
  };

  async checkHealth(): Promise<SourceHealthResult> {
    const start = Date.now();
    try {
      const res = await fetch("https://www.freelancer.com/api/projects/0.1/projects/active/?limit=1&compact=true", {
        headers: {
          "User-Agent": COMPLIANT_UA,
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(6000),
      });

      if (!res.ok) {
        return {
          status: "DEGRADED",
          message: `Freelancer.com API responded with HTTP ${res.status}`,
          latencyMs: Date.now() - start,
        };
      }

      const json = await res.json();
      if (json.status !== "success" || !json.result) {
        return {
          status: "DEGRADED",
          message: "Freelancer.com API returned non-success response structure",
          latencyMs: Date.now() - start,
        };
      }

      return {
        status: "HEALTHY",
        message: "Freelancer.com active projects API operational",
        latencyMs: Date.now() - start,
      };
    } catch (err: any) {
      return {
        status: "ERROR",
        message: `Freelancer.com health check failed: ${err.message}`,
        latencyMs: Date.now() - start,
      };
    }
  }

  async fetchLatest(options: FetchOptions): Promise<SourceFetchResult> {
    const limit = Math.min(options.limit || 35, 50);
    const queries = ["website", "react", "wordpress", "seo", ""];
    const allListings: RawDiscoveredListing[] = [];
    const seenIds = new Set<string>();

    for (const q of queries) {
      const queryParam = q ? `&query=${encodeURIComponent(q)}` : "";
      const url = `https://www.freelancer.com/api/projects/0.1/projects/active/?limit=${limit}&compact=true&job_details=true${queryParam}`;

      try {
        const res = await fetch(url, {
          headers: {
            "User-Agent": COMPLIANT_UA,
            Accept: "application/json",
          },
          signal: AbortSignal.timeout(8000),
        });

        if (!res.ok) continue;

        const data = await res.json();
        if (data.status !== "success" || !data.result?.projects) continue;

        const rawProjects: any[] = data.result.projects;
        for (const p of rawProjects) {
          const strId = String(p.id);
          if (seenIds.has(strId)) continue;
          seenIds.add(strId);

          const skills = Array.isArray(p.jobs) ? p.jobs.map((j: any) => j.name).filter(Boolean) : [];
          const isHourly = p.type === "hourly";
          const currencyCode = p.currency?.code || "USD";
          const minBudget = p.budget?.minimum;
          const maxBudget = p.budget?.maximum;
          const budgetRaw = minBudget || maxBudget
            ? `${p.currency?.sign || currencyCode} ${minBudget || 0} - ${maxBudget || minBudget} (${isHourly ? "per hour" : "fixed price"})`
            : undefined;

          const canonicalUrl = p.seo_url
            ? `https://www.freelancer.com/projects/${p.seo_url}`
            : `https://www.freelancer.com/projects/${p.id}`;

          allListings.push({
            sourceKey: this.sourceKey,
            externalId: strId,
            originalUrl: canonicalUrl,
            canonicalUrl,
            originalTitle: this.sanitizeText(p.title),
            originalDescription: this.sanitizeText(p.preview_description || p.description || p.title),
            originalLanguage: "en",
            countryCode: "GLOBAL",
            budgetRaw,
            clientRaw: {
              ownerId: p.owner_id,
              companyName: p.owner_id ? `Freelancer Client #${p.owner_id}` : undefined,
            },
            publishedAt: p.submitdate ? new Date(p.submitdate * 1000) : new Date(),
            rawMetadata: {
              projectType: p.type, // 'fixed' | 'hourly'
              currencyCode,
              budgetMin: minBudget,
              budgetMax: maxBudget,
              skills,
              status: p.status,
              hourlyInfo: p.hourly_project_info,
              searchSlice: q || "active",
            },
          });
        }
      } catch (err: any) {
        logger.warn(`[FreelancerAdapter] Slice query '${q}' failed: ${err.message}`);
      }

      if (allListings.length >= 60) break;
    }

    return {
      listings: allListings,
      hasMore: true,
      fetchedCount: allListings.length,
    };
  }

  async normalizeListing(raw: RawDiscoveredListing): Promise<NormalizedProjectListing> {
    const rawMeta = raw.rawMetadata || {};
    const isHourly = rawMeta.projectType === "hourly";
    const budgetMin = typeof rawMeta.budgetMin === "number" ? rawMeta.budgetMin : undefined;
    const budgetMax = typeof rawMeta.budgetMax === "number" ? rawMeta.budgetMax : undefined;
    const currency = rawMeta.currencyCode || "USD";

    return {
      sourceKey: this.sourceKey,
      externalId: raw.externalId,
      originalUrl: raw.originalUrl,
      canonicalUrl: raw.canonicalUrl || raw.originalUrl,
      originalTitle: raw.originalTitle,
      originalDescription: raw.originalDescription,
      originalLanguage: raw.originalLanguage || "en",
      countryCode: raw.countryCode || "GLOBAL",
      countryName: "Worldwide (Freelancer.com)",
      city: raw.city,
      budgetType: isHourly ? "HOURLY" : (budgetMin || budgetMax ? "RANGE" : "FIXED"),
      budgetAmount: budgetMax || budgetMin,
      budgetMin,
      budgetMax,
      budgetCurrency: currency,
      clientDisplayName: raw.clientRaw?.companyName || `Freelancer Client #${raw.clientRaw?.ownerId || "Unknown"}`,
      clientLocation: "Worldwide",
      clientVerified: true,
      publishedAt: raw.publishedAt,
      requiredSkills: Array.isArray(rawMeta.skills) ? rawMeta.skills : [],
      isEmploymentSignal: false, // 100% freelance project requests
      rawMetadata: rawMeta,
    };
  }
}

