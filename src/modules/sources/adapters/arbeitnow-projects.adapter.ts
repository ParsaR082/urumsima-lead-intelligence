import { ProjectProviderAdapter } from "./base";
import { ProviderSearchOptions, NormalizedProjectResult, SourceHealthCheckResult } from "../types";
import { testSourceConnection } from "../health";
import logger from "@/lib/logger";

const COMPLIANT_UA = "UrumSima-Opportunity-Intelligence/2.0 (contact: info@urumsima.com)";

export class ArbeitnowProjectsAdapter implements ProjectProviderAdapter {
  id = "PRJ-F05";
  displayName = "Arbeitnow European Job & Contract Feeds";
  domain = "employment" as const;

  isConfigured(): boolean {
    return true;
  }

  async testConnection(): Promise<SourceHealthCheckResult> {
    return testSourceConnection(this.id);
  }

  async search(options: ProviderSearchOptions): Promise<NormalizedProjectResult[]> {
    const limit = Math.min(options.limit || 20, 50);

    try {
      const url = "https://www.arbeitnow.com/api/job-board-api?page=1";
      const res = await fetch(url, {
        headers: {
          "User-Agent": COMPLIANT_UA,
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(8000),
      });

      if (!res.ok) {
        throw new Error(`Arbeitnow returned HTTP ${res.status}`);
      }

      const data = await res.json();
      const listings: any[] = (data.data || []).slice(0, limit);

      const results: NormalizedProjectResult[] = listings.map((item: any) => {
        const jobTypesList = Array.isArray(item.job_types) ? item.job_types.map((t: string) => t.toLowerCase()) : [];
        const isContractOrFreelance = jobTypesList.some(
          (t: string) => t.includes("contract") || t.includes("freelance") || t.includes("project")
        );
        const isEmploymentSignal = !isContractOrFreelance;
        const projectType = isContractOrFreelance ? "FREELANCE_CONTRACT" : "EMPLOYMENT_SIGNAL";

        return {
          sourceId: this.id,
          externalListingId: `arbeitnow-${item.slug || Math.random().toString()}`,
          title: item.title || "European Software Project Opportunity",
          canonicalUrl: item.url,
          originalUrl: item.url,
          fullDescription: (item.description || "").replace(/<[^>]*>/g, "").slice(0, 1000),
          category: "Software & Web Development",
          projectType,
          budgetType: "NOT_DISCLOSED" as const,
          clientDisplayName: item.company_name || "Enterprise Client",
          clientLocation: item.location || options.countryName || "Germany / Europe",
          clientVerified: true,
          postedDate: item.created_at ? new Date(item.created_at * 1000) : new Date(),
          listingStatus: "OPEN" as const,
          requiredSkills: Array.isArray(item.tags) ? item.tags : ["JavaScript", "Full Stack", "Web Development"],
          isEmploymentSignal,
          provenance: {
            title: "arbeitnow.data.title",
            canonicalUrl: "arbeitnow.data.url",
            clientDisplayName: "arbeitnow.data.company_name",
          },
          rawMetadata: {
            remote: item.remote,
            job_types: item.job_types,
          },
        };
      });

      logger.info(`[PRJ-F05] Discovered ${results.length} project signals from Arbeitnow`);
      return results;
    } catch (err: any) {
      logger.warn(`[PRJ-F05] Arbeitnow search failed: ${err.message}`);
      return [];
    }
  }
}

