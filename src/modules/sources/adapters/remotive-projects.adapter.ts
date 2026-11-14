import { ProjectProviderAdapter } from "./base";
import { ProviderSearchOptions, NormalizedProjectResult, SourceHealthCheckResult } from "../types";
import { testSourceConnection } from "../health";
import logger from "@/lib/logger";

const COMPLIANT_UA = "UrumSima-Opportunity-Intelligence/2.0 (contact: info@urumsima.com)";

export class RemotiveProjectsAdapter implements ProjectProviderAdapter {
  id = "PRJ-F04";
  displayName = "Remotive Remote Opportunities API";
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
      const url = `https://remotive.com/api/remote-jobs?limit=${limit}`;
      const res = await fetch(url, {
        headers: {
          "User-Agent": COMPLIANT_UA,
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(8000),
      });

      if (!res.ok) {
        throw new Error(`Remotive returned HTTP ${res.status}`);
      }

      const data = await res.json();
      const jobs: any[] = (data.jobs || []).slice(0, limit);

      const results: NormalizedProjectResult[] = jobs.map((job: any) => {
        const salary = job.salary || "";
        const budgetType = salary.includes("$") || salary.includes("€") ? "FIXED" : "NOT_DISCLOSED";
        const jobTypeStr = (job.job_type || "").toLowerCase();
        const isContractOrFreelance =
          jobTypeStr.includes("contract") ||
          jobTypeStr.includes("freelance") ||
          jobTypeStr.includes("project");
        const isEmploymentSignal = !isContractOrFreelance;
        const projectType = isContractOrFreelance ? "FREELANCE_CONTRACT" : "EMPLOYMENT_SIGNAL";

        return {
          sourceId: this.id,
          externalListingId: `remotive-${job.id}`,
          title: job.title || "Software Project Opportunity",
          canonicalUrl: job.url,
          originalUrl: job.url,
          fullDescription: (job.description || "").replace(/<[^>]*>/g, "").slice(0, 1000),
          category: job.category || "Software Development",
          projectType,
          budgetType: budgetType as any,
          clientDisplayName: job.company_name || "Confidential Client",
          clientLocation: job.candidate_required_location || "Worldwide",
          clientVerified: true,
          postedDate: job.publication_date ? new Date(job.publication_date) : new Date(),
          listingStatus: "OPEN" as const,
          requiredSkills: Array.isArray(job.tags) ? job.tags : ["Web Development", "TypeScript", "React"],
          isEmploymentSignal,
          provenance: {
            title: "remotive.job.title",
            canonicalUrl: "remotive.job.url",
            clientDisplayName: "remotive.job.company_name",
          },
          rawMetadata: {
            salary: job.salary,
            job_type: job.job_type,
          },
        };
      });

      logger.info(`[PRJ-F04] Discovered ${results.length} project signals from Remotive`);
      return results;
    } catch (err: any) {
      logger.warn(`[PRJ-F04] Remotive search failed: ${err.message}`);
      return [];
    }
  }
}

