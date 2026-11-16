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

export class RemoteOKProjectAdapter extends BaseProjectAdapter {
  sourceKey = "remoteok-projects";
  sourceName = "RemoteOK (پروژه‌ها و قراردادهای دورکاری بین‌المللی)";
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
    termsNotes: "Uses official RemoteOK public API for remote tech and web opportunities.",
  };

  private apiUrl = "https://remoteok.com/api";

  async checkHealth(): Promise<SourceHealthResult> {
    const start = Date.now();
    try {
      const res = await fetch(this.apiUrl, {
        headers: { "User-Agent": COMPLIANT_UA, Accept: "application/json" },
        signal: AbortSignal.timeout(6000),
      });

      if (!res.ok) {
        return {
          status: "DEGRADED",
          message: `RemoteOK returned HTTP ${res.status}`,
          latencyMs: Date.now() - start,
        };
      }

      return {
        status: "HEALTHY",
        message: "RemoteOK API operational",
        latencyMs: Date.now() - start,
      };
    } catch (err: any) {
      return {
        status: "DEGRADED",
        message: `RemoteOK check failed: ${err.message}`,
        latencyMs: Date.now() - start,
      };
    }
  }

  async fetchLatest(options: FetchOptions): Promise<SourceFetchResult> {
    const allListings: RawDiscoveredListing[] = [];

    try {
      const res = await fetch(this.apiUrl, {
        headers: { "User-Agent": COMPLIANT_UA, Accept: "application/json" },
        signal: AbortSignal.timeout(10000),
      });

      if (!res.ok) {
        throw new Error(`RemoteOK HTTP error ${res.status}`);
      }

      const data = await res.json();
      if (!Array.isArray(data)) {
        throw new Error("Invalid RemoteOK response format");
      }

      // First item is legal/disclaimer, items from index 1 are jobs
      const jobs = data.slice(1);
      const limit = Math.min(options.limit || 50, 100);

      for (const j of jobs) {
        if (!j || !j.id || !j.position) continue;

        const title = `${j.position} at ${j.company || "Remote Co"}`;
        const tags: string[] = Array.isArray(j.tags) ? j.tags : [];
        const fullUrl = j.url || `https://remoteok.com/remote-jobs/${j.id}`;
        const applyUrl = j.apply_url || fullUrl;
        const description = (j.description || "").replace(/<[^>]+>/g, " ").trim();

        // Check if digital/tech related
        const isTechOrWeb =
          tags.some((t) => ["dev", "web", "frontend", "front end", "backend", "full stack", "react", "node", "python", "design", "ui", "ux", "engineer", "software", "api", "seo"].includes(t.toLowerCase())) ||
          /\b(developer|engineer|frontend|backend|fullstack|web|react|wordpress|shopify|ui\/ux|designer|architect|seo)\b/i.test(j.position);

        if (!isTechOrWeb) continue;

        const publishedAt = j.date ? new Date(j.date) : new Date();

        allListings.push({
          sourceKey: this.sourceKey,
          externalId: String(j.id),
          originalUrl: applyUrl,
          canonicalUrl: fullUrl,
          originalTitle: this.sanitizeText(title),
          originalDescription: this.sanitizeText(`Company: ${j.company || "Remote"}\nLocation: ${j.location || "100% Remote (Worldwide)"}\nTags: ${tags.join(", ")}\n\nApply URL: ${applyUrl}\n\n${description}`),
          originalLanguage: "en",
          countryCode: "GLOBAL",
          clientRaw: {
            companyName: j.company,
            companyLogo: j.company_logo,
            location: j.location,
          },
          publishedAt,
          rawMetadata: {
            tags,
            applyUrl,
            slug: j.slug,
          },
        });

        if (allListings.length >= limit) break;
      }
    } catch (err: any) {
      logger.warn(`[RemoteOKAdapter] Fetch error: ${err.message}`);
    }

    return {
      listings: allListings,
      hasMore: false,
      fetchedCount: allListings.length,
    };
  }

  async normalizeListing(raw: RawDiscoveredListing): Promise<NormalizedProjectListing> {
    const tags: string[] = raw.rawMetadata?.tags || [];
    const skills = tags.length > 0 ? tags.slice(0, 10) : ["Remote Web Development", "Full Stack"];

    return {
      sourceKey: this.sourceKey,
      externalId: raw.externalId,
      originalUrl: raw.originalUrl,
      canonicalUrl: raw.canonicalUrl || raw.originalUrl,
      originalTitle: raw.originalTitle,
      originalDescription: raw.originalDescription,
      originalLanguage: "en",
      countryCode: "GLOBAL",
      countryName: "Worldwide (Remote)",
      publishedAt: raw.publishedAt || new Date(),
      clientDisplayName: raw.clientRaw?.companyName,
      clientLocation: raw.clientRaw?.location || "Remote",
      requiredSkills: skills,
      budgetType: "NOT_DISCLOSED",
      budgetCurrency: "USD",
      isEmploymentSignal: false,
      rawMetadata: raw.rawMetadata || {},
    };
  }
}
export default RemoteOKProjectAdapter;
