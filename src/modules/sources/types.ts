import { z } from "zod";

export const SourceDomainSchema = z.enum([
  "business",
  "project",
  "employment",
  "procurement",
  "web_search",
  "enrichment",
  "audit",
  "ai",
]);
export type SourceDomain = z.infer<typeof SourceDomainSchema>;

export const SourceAccessModeSchema = z.enum([
  "AVAILABLE_API",
  "AVAILABLE_DATASET",
  "AVAILABLE_FEED",
  "MANUAL_IMPORT_ONLY",
  "MANUAL_RESEARCH_ONLY",
  "PENDING_REVIEW",
  "UNAVAILABLE",
]);
export type SourceAccessMode = z.infer<typeof SourceAccessModeSchema>;

export const SourceHealthStateSchema = z.enum([
  "HEALTHY",
  "DEGRADED",
  "ERROR",
  "UNKNOWN",
  "NEEDS_CREDENTIALS",
  "MANUAL_ONLY",
]);
export type SourceHealthState = z.infer<typeof SourceHealthStateSchema>;

export const CanonicalSourceMetadataSchema = z.object({
  id: z.string(),
  displayName: z.string(),
  domain: SourceDomainSchema,
  accessMode: SourceAccessModeSchema,
  costCategory: z.enum(["FREE", "PAID_USAGE", "COMMERCIAL_CONTRACT", "MANUAL"]),
  authType: z.enum(["NONE", "API_KEY", "OAUTH2", "BASIC", "ACCOUNT_REQUIRED"]),
  envKeyNames: z.array(z.string()).default([]),
  homepageUrl: z.string().url().nullable().optional(),
  docsUrl: z.string().url().nullable().optional(),
  countryCoverage: z.array(z.string()).default(["GLOBAL"]),
  knownLimitations: z.string().nullable().optional(),
  rateLimitRps: z.number().nullable().optional(),
  concurrencyLimit: z.number().default(1),
  attributionRequired: z.boolean().default(false),
  attributionText: z.string().nullable().optional(),
  attributionUrl: z.string().nullable().optional(),
  licenseTermsUrl: z.string().nullable().optional(),
  enabled: z.boolean().default(false),
  exportEligible: z.boolean().default(true),
  lastHealthStatus: SourceHealthStateSchema.default("UNKNOWN"),
  lastTestedAt: z.date().nullable().optional(),
  lastErrorMessage: z.string().nullable().optional(),
});
export type CanonicalSourceMetadata = z.infer<typeof CanonicalSourceMetadataSchema>;

export interface SourceHealthCheckResult {
  sourceId: string;
  status: SourceHealthState;
  latencyMs?: number;
  message: string;
  testedAt: Date;
}

export interface ProviderSearchOptions {
  query?: string;
  countryCode?: string; // Optional: empty or "GLOBAL" means worldwide
  countryName?: string;
  city?: string;
  region?: string;
  industryKey?: string;
  category?: string;
  keywords?: string[];
  limit?: number;
  cursor?: string;
  budgetMin?: number;
  budgetMax?: number;
  currency?: string;
}

export interface NormalizedBusinessResult {
  sourceId: string;
  externalId: string;
  name: string;
  category?: string;
  countryCode?: string;
  countryName?: string;
  city?: string;
  address?: string;
  websiteUrl?: string | null;
  phone?: string | null;
  email?: string | null;
  instagramUrl?: string | null;
  facebookUrl?: string | null;
  whatsappPhone?: string | null;
  linkedinUrl?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  provenance: Record<string, string>;
  rawMetadata?: Record<string, any>;
}

export interface NormalizedProjectResult {
  sourceId: string;
  externalListingId: string;
  title: string;
  canonicalUrl?: string | null;
  originalUrl?: string | null;
  fullDescription?: string | null;
  category?: string | null;
  projectType?: string | null;
  budgetType: "FIXED" | "HOURLY" | "RANGE" | "NOT_DISCLOSED";
  budgetMin?: number | null;
  budgetMax?: number | null;
  currency?: string | null;
  clientDisplayName?: string | null;
  clientLocation?: string | null;
  clientVerified?: boolean;
  postedDate?: Date | null;
  deadline?: Date | null;
  listingStatus: "OPEN" | "CLOSED" | "EXPIRED" | "PAUSED" | "UNKNOWN";
  requiredSkills: string[];
  isEmploymentSignal?: boolean;
  provenance: Record<string, string>;
  rawMetadata?: Record<string, any>;
}

