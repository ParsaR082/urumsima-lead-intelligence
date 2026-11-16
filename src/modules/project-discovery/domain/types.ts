import { z } from "zod";

export type SourceCategory =
  | "FREELANCE"
  | "CLASSIFIED"
  | "SOCIAL"
  | "FORUM"
  | "PROCUREMENT"
  | "JOB_BOARD"
  | "OTHER";

export type AccessMethod =
  | "API"
  | "RSS"
  | "SCRAPE_PUBLIC"
  | "WEBHOOK"
  | "DATASET";

export type HealthStatus = "HEALTHY" | "DEGRADED" | "ERROR" | "DISABLED";

export type OpportunityIntent =
  | "DIRECT_FREELANCE_PROJECT"
  | "FIXED_PRICE_PROJECT"
  | "HOURLY_CONTRACT"
  | "AGENCY_SERVICE_REQUEST"
  | "BUSINESS_SERVICE_REQUEST"
  | "DEVELOPER_RECOMMENDATION_REQUEST"
  | "QUOTATION_REQUEST"
  | "REQUEST_FOR_PROPOSALS"
  | "PUBLIC_TENDER"
  | "CONTRACT_OPPORTUNITY"
  | "CONTRACTOR_JOB"
  | "PERMANENT_EMPLOYMENT_VACANCY"
  | "GENERAL_DISCUSSION"
  | "SELF_PROMOTION"
  | "IRRELEVANT"
  | "INSUFFICIENT_INFORMATION";

export type ServiceCategory =
  | "CORPORATE_WEBSITE"
  | "ECOMMERCE_DEVELOPMENT"
  | "WEBSITE_REDESIGN"
  | "LANDING_PAGE"
  | "PORTFOLIO_WEBSITE"
  | "RESTAURANT_HOTEL_WEBSITE"
  | "WEB_APPLICATION"
  | "MOBILE_APP_IOS"
  | "MOBILE_APP_ANDROID"
  | "CROSS_PLATFORM_MOBILE"
  | "CUSTOM_SOFTWARE"
  | "SAAS_DEVELOPMENT"
  | "CRM_ERP_DASHBOARD"
  | "UI_UX_DESIGN"
  | "FRONTEND_DEVELOPMENT"
  | "BACKEND_API"
  | "WORDPRESS_SHOPIFY"
  | "SEO_OPTIMIZATION"
  | "BUSINESS_AUTOMATION"
  | "BOOKING_PAYMENT_SYSTEM"
  | "DATABASE_DEVELOPMENT"
  | "OTHER_DIGITAL_SERVICE";

export interface SourceCapabilities {
  hasPagination: boolean;
  hasTimestamps: boolean;
  supportsIncremental: boolean;
  accessMethod: AccessMethod;
  countryCoverage: string[];
  supportedLanguages: string[];
  rateLimitRpm: number;
  recommendedPollIntervalSeconds: number;
  requiresAuth: boolean;
  authEnvKeys?: string[];
  termsNotes?: string;
}

export interface RawDiscoveredListing {
  sourceKey: string;
  externalId: string;
  originalUrl: string;
  canonicalUrl?: string;
  originalTitle: string;
  originalDescription?: string;
  originalLanguage?: string;
  countryCode?: string;
  city?: string;
  budgetRaw?: string;
  budgetAmount?: number;
  budgetCurrency?: string;
  clientRaw?: Record<string, any>;
  publishedAt?: Date;
  rawMetadata?: Record<string, any>;
}

export interface NormalizedProjectListing {
  sourceKey: string;
  externalId: string;
  originalUrl: string;
  canonicalUrl?: string;
  originalTitle: string;
  originalDescription?: string;
  originalLanguage?: string;
  countryCode?: string;
  countryName?: string;
  city?: string;
  budgetType?: "FIXED" | "HOURLY" | "RANGE" | "NOT_DISCLOSED";
  budgetAmount?: number;
  budgetCurrency?: string;
  budgetMin?: number;
  budgetMax?: number;
  clientDisplayName?: string;
  clientLocation?: string;
  clientVerified?: boolean;
  publishedAt?: Date;
  deadline?: Date;
  requiredSkills: string[];
  isEmploymentSignal: boolean;
  rawMetadata: Record<string, any>;
}

export interface FetchOptions {
  cursor?: string;
  since?: Date;
  limit?: number;
  keywords?: string[];
}

export interface SourceFetchResult {
  listings: RawDiscoveredListing[];
  nextCursor?: string;
  hasMore: boolean;
  fetchedCount: number;
}

export interface ValidationResult {
  isValid: boolean;
  errors?: string[];
}

export interface SourceHealthResult {
  status: HealthStatus;
  message?: string;
  latencyMs?: number;
}

export interface ProjectSourceAdapter {
  sourceKey: string;
  sourceName: string;
  category: SourceCategory;
  capabilities: SourceCapabilities;

  validateConfiguration(): Promise<ValidationResult>;
  checkHealth(): Promise<SourceHealthResult>;
  fetchLatest(options: FetchOptions): Promise<SourceFetchResult>;
  normalizeListing(raw: RawDiscoveredListing): Promise<NormalizedProjectListing>;
}

export interface ProjectClassificationResult {
  intent: OpportunityIntent;
  isQualifiedProject: boolean;
  isPermanentEmployment: boolean;
  serviceCategories: ServiceCategory[];
  technologies: string[];
  titleFa: string;
  summaryFa: string;
  urgency: "LOW" | "NORMAL" | "HIGH" | "URGENT";
  confidenceScore: number; // 0.0 to 1.0
  intentScore: number; // 0 to 100
  reasoning: string;

  // Taxonomy V2 3-Dimensional Decoupled Classification (Phase 4.4)
  relevance?: "RELEVANT" | "IRRELEVANT" | "INSUFFICIENT_INFORMATION";
  clientIntent?: "DIRECT_CLIENT_REQUEST" | "FREELANCE_CONTRACT" | "EMPLOYMENT" | "CONTRACTOR_VACANCY" | "PUBLIC_TENDER" | "SELF_PROMOTION" | "GENERAL_DISCUSSION" | "UNKNOWN";
  commercialActionability?: "ACTIONABLE" | "MICRO_BUDGET_INFEASIBLE" | "PROCUREMENT_BARRIERS" | "INDIVIDUAL_ONLY" | "GEOGRAPHICALLY_RESTRICTED" | "INSUFFICIENT_DETAILS" | "CLOSED_OR_EXPIRED" | "NEEDS_MANUAL_REVIEW";
  ruleVersion?: string;
}

export interface ProjectScoreResult {
  overallScore: number; // 0 to 100
  skillsFitScore: number; // 30%
  budgetFitScore: number; // 20%
  clientCredibilityScore: number; // 15%
  feasibilityScore: number; // 15%
  commercialAttractivenessScore: number; // 10%
  freshnessScore: number; // 10%
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  status: "NEW" | "NEEDS_REVIEW" | "QUALIFIED" | "HIGH_PRIORITY" | "ARCHIVED";
  explanation: string;

  // Multi-dimensional breakdown (Phase 4.2)
  serviceRelevanceScore?: number;
  clientPurchaseIntentScore?: number;
  agencySuitabilityScore?: number;
  marginScore?: number;
  geographicEligibilityScore?: number;
  remoteDeliveryFeasibilityScore?: number;
  platformConstraintScore?: number;
  directContactScore?: number;
  hasDirectContact?: boolean;
}

