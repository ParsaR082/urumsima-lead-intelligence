import {
  ProjectSourceAdapter,
  SourceCapabilities,
  SourceCategory,
  SourceHealthResult,
  ValidationResult,
  FetchOptions,
  SourceFetchResult,
  RawDiscoveredListing,
  NormalizedProjectListing,
} from "../domain/types";
import logger from "@/lib/logger";

export abstract class BaseProjectAdapter implements ProjectSourceAdapter {
  abstract sourceKey: string;
  abstract sourceName: string;
  abstract category: SourceCategory;
  abstract capabilities: SourceCapabilities;

  async validateConfiguration(): Promise<ValidationResult> {
    if (this.capabilities.requiresAuth && this.capabilities.authEnvKeys) {
      const missingKeys = this.capabilities.authEnvKeys.filter((k) => !process.env[k]);
      if (missingKeys.length > 0) {
        return {
          isValid: false,
          errors: [`Missing required environment variables: ${missingKeys.join(", ")}`],
        };
      }
    }
    return { isValid: true };
  }

  async checkHealth(): Promise<SourceHealthResult> {
    const start = Date.now();
    try {
      const configVal = await this.validateConfiguration();
      if (!configVal.isValid) {
        return {
          status: "DEGRADED",
          message: configVal.errors?.join("; ") || "Configuration invalid",
          latencyMs: Date.now() - start,
        };
      }
      return {
        status: "HEALTHY",
        message: "Source operational",
        latencyMs: Date.now() - start,
      };
    } catch (err: any) {
      return {
        status: "ERROR",
        message: err.message || "Health check failed",
        latencyMs: Date.now() - start,
      };
    }
  }

  abstract fetchLatest(options: FetchOptions): Promise<SourceFetchResult>;
  abstract normalizeListing(raw: RawDiscoveredListing): Promise<NormalizedProjectListing>;

  protected sanitizeText(text?: string | null): string {
    if (!text) return "";
    return text
      .replace(/<[^>]*>/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#039;/g, "'")
      .replace(/\s+/g, " ")
      .trim();
  }
}

