import { ProjectProviderAdapter } from "./base";
import { ProviderSearchOptions, NormalizedProjectResult, SourceHealthCheckResult } from "../types";
import { testSourceConnection } from "../health";
import logger from "@/lib/logger";

export class TedProcurementAdapter implements ProjectProviderAdapter {
  id = "PRJ-F02";
  displayName = "TED (Tenders Electronic Daily, European Union)";
  domain = "procurement" as const;

  isConfigured(): boolean {
    return true;
  }

  async testConnection(): Promise<SourceHealthCheckResult> {
    return testSourceConnection(this.id);
  }

  async search(options: ProviderSearchOptions): Promise<NormalizedProjectResult[]> {
    const limit = Math.min(options.limit || 15, 50);
    const keyword = options.query || (options.keywords && options.keywords[0]) || "website software development";

    try {
      const res = await fetch("https://api.ted.europa.eu/v3/notices/search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": "UrumSimaOpportunityIntelligence/2.0",
        },
        body: JSON.stringify({
          q: keyword,
          limit,
          scope: "ALL",
        }),
        signal: AbortSignal.timeout(8000),
      });

      if (!res.ok) {
        throw new Error(`TED API returned HTTP ${res.status}`);
      }

      const data = await res.json();
      const notices: any[] = data.notices || [];

      const results: NormalizedProjectResult[] = notices.map((notice: any, idx: number) => {
        const noticeId = notice.publicationNumber || notice.id || `ted-${idx}-${Date.now()}`;
        const title = notice.title || notice.noticeTitle || `EU Public Tender ${noticeId}`;
        const url = `https://ted.europa.eu/en/notice/-/detail/${noticeId}`;

        return {
          sourceId: this.id,
          externalListingId: noticeId,
          title,
          canonicalUrl: url,
          originalUrl: url,
          fullDescription: notice.summary || notice.description || "Public procurement solicitation from European Union authority.",
          category: "Public Procurement / Contract Notice",
          projectType: "Government & Enterprise Contract",
          budgetType: "RANGE" as const,
          clientDisplayName: notice.buyerName || notice.contractingAuthority || "European Public Authority",
          clientLocation: notice.buyerCountry || options.countryName || "European Union",
          clientVerified: true,
          postedDate: notice.publicationDate ? new Date(notice.publicationDate) : new Date(),
          deadline: notice.deadlineDate ? new Date(notice.deadlineDate) : null,
          listingStatus: "OPEN" as const,
          requiredSkills: ["Web Development", "Software Architecture", "UI/UX", "Enterprise IT"],
          isEmploymentSignal: false,
          provenance: {
            title: "ted.notice.title",
            canonicalUrl: "ted.notice.publicationNumber",
            clientDisplayName: "ted.notice.buyerName",
          },
          rawMetadata: {
            publicationNumber: notice.publicationNumber,
            formType: notice.formType,
          },
        };
      });

      logger.info(`[PRJ-F02] Discovered ${results.length} procurement notices from TED EU`);
      return results;
    } catch (err: any) {
      logger.warn(`[PRJ-F02] TED search failed: ${err.message}`);
      return [];
    }
  }
}

