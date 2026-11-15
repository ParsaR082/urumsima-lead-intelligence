import {
  NormalizedProjectListing,
  ProjectClassificationResult,
  ProjectScoreResult,
} from "../domain/types";

export interface ScoreInput {
  normalized: NormalizedProjectListing;
  classification: ProjectClassificationResult;
}

export class ProjectScoringEngine {
  /**
   * Calculate 6-factor commercial opportunity score (0 to 100)
   */
  calculateScore(input: ScoreInput): ProjectScoreResult {
    const { normalized, classification } = input;

    // If permanent employment vacancy, general discussion, or self-promotion, cap score strictly below 40
    if (
      classification.isPermanentEmployment ||
      classification.intent === "PERMANENT_EMPLOYMENT_VACANCY" ||
      classification.intent === "GENERAL_DISCUSSION" ||
      classification.intent === "SELF_PROMOTION" ||
      classification.intent === "IRRELEVANT"
    ) {
      return {
        overallScore: classification.intent === "SELF_PROMOTION" ? 15 : 28,
        skillsFitScore: 20,
        budgetFitScore: 10,
        clientCredibilityScore: 30,
        feasibilityScore: 20,
        commercialAttractivenessScore: 10,
        freshnessScore: 50,
        priority: "LOW",
        status: "ARCHIVED",
        explanation: `${classification.intent} listing filtered out from freelance/outsourced project pipeline.`,
      };
    }

    // 1. Skills and Service Fit (30%)
    let skillsFitScore = 60;
    if (classification.serviceCategories.length > 0) {
      skillsFitScore += 20;
    }
    if (classification.technologies.length > 0) {
      skillsFitScore += 10;
    }
    if (
      classification.intent === "DIRECT_FREELANCE_PROJECT" ||
      classification.intent === "FIXED_PRICE_PROJECT" ||
      classification.intent === "HOURLY_CONTRACT" ||
      classification.intent === "AGENCY_SERVICE_REQUEST" ||
      classification.intent === "REQUEST_FOR_PROPOSALS"
    ) {
      skillsFitScore += 10;
    }
    skillsFitScore = Math.min(100, skillsFitScore);

    // 2. Budget and Commercial Value (20%)
    let budgetFitScore = 50; // Neutral baseline when not disclosed
    if (normalized.budgetMax && normalized.budgetMax > 0) {
      const budgetEur = normalized.budgetCurrency === "USD" ? normalized.budgetMax * 0.92 : normalized.budgetMax;
      if (budgetEur >= 5000) budgetFitScore = 95;
      else if (budgetEur >= 2500) budgetFitScore = 85;
      else if (budgetEur >= 1000) budgetFitScore = 75;
      else if (budgetEur >= 500) budgetFitScore = 65;
      else budgetFitScore = 45;
    } else if (normalized.budgetType === "HOURLY" || classification.intent === "HOURLY_CONTRACT") {
      budgetFitScore = 75;
    }

    // 3. Client Credibility (15%)
    let clientCredibilityScore = 55; // Neutral baseline
    if (normalized.clientVerified) clientCredibilityScore += 25;
    if (normalized.clientDisplayName) clientCredibilityScore += 15;
    if (normalized.clientLocation) clientCredibilityScore += 5;
    clientCredibilityScore = Math.min(100, clientCredibilityScore);

    // 4. Project Feasibility (15%)
    let feasibilityScore = 70;
    if (classification.serviceCategories.includes("CUSTOM_SOFTWARE") || classification.serviceCategories.includes("SAAS_DEVELOPMENT")) {
      feasibilityScore = 80;
    }
    if (
      classification.serviceCategories.includes("ECOMMERCE_DEVELOPMENT") ||
      classification.serviceCategories.includes("WEBSITE_REDESIGN") ||
      classification.serviceCategories.includes("CORPORATE_WEBSITE") ||
      classification.serviceCategories.includes("WEB_APPLICATION") ||
      classification.serviceCategories.includes("CROSS_PLATFORM_MOBILE")
    ) {
      feasibilityScore = 90;
    }

    // 5. Commercial Attractiveness (10%)
    let commercialAttractivenessScore = 70;
    if (classification.intent === "AGENCY_SERVICE_REQUEST" || classification.intent === "PUBLIC_TENDER" || classification.intent === "REQUEST_FOR_PROPOSALS") {
      commercialAttractivenessScore = 95;
    } else if (classification.intent === "DIRECT_FREELANCE_PROJECT" || classification.intent === "FIXED_PRICE_PROJECT") {
      commercialAttractivenessScore = 90;
    } else if (classification.intent === "HOURLY_CONTRACT") {
      commercialAttractivenessScore = 85;
    }

    // 6. Freshness and Action Window (10%)
    let freshnessScore = 80;
    if (normalized.publishedAt) {
      const hoursAgo = (Date.now() - normalized.publishedAt.getTime()) / (1000 * 3600);
      if (hoursAgo <= 6) freshnessScore = 100;
      else if (hoursAgo <= 24) freshnessScore = 90;
      else if (hoursAgo <= 72) freshnessScore = 75;
      else if (hoursAgo <= 168) freshnessScore = 60;
      else freshnessScore = 40;
    }

    // Overall Weighted Score
    const rawScore =
      0.30 * skillsFitScore +
      0.20 * budgetFitScore +
      0.15 * clientCredibilityScore +
      0.15 * feasibilityScore +
      0.10 * commercialAttractivenessScore +
      0.10 * freshnessScore;

    const overallScore = Math.round(Math.max(0, Math.min(100, rawScore)));

    let priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT" = "MEDIUM";
    let status: "NEW" | "NEEDS_REVIEW" | "QUALIFIED" | "HIGH_PRIORITY" | "ARCHIVED" = "QUALIFIED";

    if (overallScore >= 85) {
      priority = classification.urgency === "URGENT" ? "URGENT" : "HIGH";
      status = "HIGH_PRIORITY";
    } else if (overallScore >= 70) {
      priority = "HIGH";
      status = "HIGH_PRIORITY";
    } else if (overallScore >= 50) {
      priority = "MEDIUM";
      status = "QUALIFIED";
    } else if (overallScore >= 30) {
      priority = "LOW";
      status = "NEEDS_REVIEW";
    } else {
      priority = "LOW";
      status = "ARCHIVED";
    }

    const explanation = `Score: ${overallScore}/100 (Skills: ${skillsFitScore}, Budget: ${budgetFitScore}, Client: ${clientCredibilityScore}, Feasibility: ${feasibilityScore}, Attractiveness: ${commercialAttractivenessScore}, Freshness: ${freshnessScore}). Intent: ${classification.intent}.`;

    return {
      overallScore,
      skillsFitScore,
      budgetFitScore,
      clientCredibilityScore,
      feasibilityScore,
      commercialAttractivenessScore,
      freshnessScore,
      priority,
      status,
      explanation,
    };
  }
}

export const projectScoringEngine = new ProjectScoringEngine();
export default projectScoringEngine;

