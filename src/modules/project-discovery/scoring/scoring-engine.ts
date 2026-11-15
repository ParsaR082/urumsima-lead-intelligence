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
   * Calculate 8-dimensional commercial opportunity score (0 to 100)
   *
   * Scoring Dimensions:
   * 1. Service Relevance (25%)
   * 2. Client Purchase Intent (15%)
   * 3. Agency Suitability & B2B Feasibility (20%)
   * 4. Budget & Expected Margin (15%)
   * 5. Geographic Eligibility (5%)
   * 6. Remote Delivery Feasibility (5%)
   * 7. Platform & Competition Constraints (5%)
   * 8. Deadline & Freshness (10%)
   */
  calculateScore(input: ScoreInput): ProjectScoreResult {
    const { normalized, classification } = input;
    const title = (normalized.originalTitle || "").toLowerCase();
    const text = `${title} ${(normalized.originalDescription || "").toLowerCase()}`;

    // If permanent employment vacancy, general discussion, self-promotion, or irrelevant, cap score strictly below 40
    if (
      classification.isPermanentEmployment ||
      classification.intent === "PERMANENT_EMPLOYMENT_VACANCY" ||
      classification.intent === "GENERAL_DISCUSSION" ||
      classification.intent === "SELF_PROMOTION" ||
      classification.intent === "IRRELEVANT" ||
      classification.intent === "INSUFFICIENT_INFORMATION" ||
      !classification.isQualifiedProject
    ) {
      return {
        overallScore: classification.intent === "SELF_PROMOTION" ? 15 : 24,
        skillsFitScore: 20,
        budgetFitScore: 10,
        clientCredibilityScore: 30,
        feasibilityScore: 20,
        commercialAttractivenessScore: 10,
        freshnessScore: 50,
        priority: "LOW",
        status: "ARCHIVED",
        explanation: `${classification.intent} listing filtered out from freelance/outsourced project pipeline.`,
        serviceRelevanceScore: 20,
        clientPurchaseIntentScore: 10,
        agencySuitabilityScore: 15,
        marginScore: 10,
        geographicEligibilityScore: 50,
        remoteDeliveryFeasibilityScore: 50,
        platformConstraintScore: 30,
      };
    }

    // 1. Service Relevance (25%)
    let serviceRelevanceScore = 50;
    const coreServices = [
      "CORPORATE_WEBSITE",
      "WEBSITE_REDESIGN",
      "ECOMMERCE_DEVELOPMENT",
      "WORDPRESS_SHOPIFY",
      "WEB_APPLICATION",
      "CROSS_PLATFORM_MOBILE",
      "UI_UX_DESIGN",
      "SEO_OPTIMIZATION",
    ];

    const hasCoreService = classification.serviceCategories.some((sc) => coreServices.includes(sc));
    if (hasCoreService) {
      serviceRelevanceScore = 90;
      if (classification.technologies.length > 0) serviceRelevanceScore += 10;
    } else if (
      classification.serviceCategories.includes("CUSTOM_SOFTWARE") ||
      classification.serviceCategories.includes("SAAS_DEVELOPMENT") ||
      classification.serviceCategories.includes("BACKEND_API")
    ) {
      serviceRelevanceScore = 75;
    } else if (classification.serviceCategories.length > 0) {
      serviceRelevanceScore = 60;
    } else {
      serviceRelevanceScore = 40;
    }
    serviceRelevanceScore = Math.min(100, serviceRelevanceScore);

    // 2. Client Purchase Intent (15%)
    let clientPurchaseIntentScore = 70;
    if (classification.intent === "AGENCY_SERVICE_REQUEST") {
      clientPurchaseIntentScore = 95;
    } else if (classification.intent === "DIRECT_FREELANCE_PROJECT" || classification.intent === "FIXED_PRICE_PROJECT") {
      clientPurchaseIntentScore = 90;
    } else if (classification.intent === "HOURLY_CONTRACT" || classification.intent === "CONTRACT_OPPORTUNITY") {
      clientPurchaseIntentScore = 80;
    } else if (classification.intent === "PUBLIC_TENDER" || classification.intent === "REQUEST_FOR_PROPOSALS") {
      clientPurchaseIntentScore = 75;
    }
    clientPurchaseIntentScore = Math.min(100, clientPurchaseIntentScore);

    // 3. Agency Suitability & B2B Feasibility (20%)
    let agencySuitabilityScore = 80; // Baseline for direct digital projects
    let suitabilityReason = "Standard B2B outsourced project scope";

    if (classification.intent === "PUBLIC_TENDER" || normalized.sourceKey.includes("ted")) {
      // Evaluate actual public procurement participation barriers
      const isInstitutionalHardwareOrResell =
        /\b(storage|uipath|microsoft 365|licen[cs]|locomotive|etcs|bilet[oó]w|automaty)\b/i.test(text);
      const isNonEnglishGermanLanguage =
        normalized.countryCode &&
        !["DEU", "AUT", "CHE", "IRL", "GBR", "USA", "GLOBAL"].includes(normalized.countryCode);

      if (isInstitutionalHardwareOrResell) {
        agencySuitabilityScore = 20;
        suitabilityReason = "Enterprise software licensing or physical hardware procurement; unsuitable for digital agency";
      } else if (isNonEnglishGermanLanguage) {
        agencySuitabilityScore = 30;
        suitabilityReason = `EU public tender in non-core jurisdiction (${normalized.countryCode}) requiring national procurement registration and language dossier`;
      } else {
        agencySuitabilityScore = 45;
        suitabilityReason = "Formal EU public procurement tender; requires ESPD accreditation and balance-sheet guarantees";
      }
    } else if (
      normalized.clientDisplayName?.toLowerCase().includes("lemon.io") ||
      title.includes("recruiter") ||
      title.includes("talent network")
    ) {
      agencySuitabilityScore = 25;
      suitabilityReason = "Individual developer talent pool intake; rejects B2B agency representation";
    }
    agencySuitabilityScore = Math.min(100, Math.max(10, agencySuitabilityScore));

    // 4. Budget & Expected Margin (15%)
    // - Missing budget never disqualifies (neutral 50)
    // - Large budget does not automatically inflate if suitability is low
    // - Micro-budgets (<$100) are penalized
    let budgetFitScore = 50;
    let budgetExplanation = "Budget undisclosed (scored neutrally, not disqualified)";

    if (normalized.budgetMax && normalized.budgetMax > 0) {
      const currency = normalized.budgetCurrency || "USD";
      let budgetEur = normalized.budgetMax;
      if (currency === "USD") budgetEur = normalized.budgetMax * 0.92;
      else if (currency === "INR") budgetEur = normalized.budgetMax * 0.011;
      else if (currency === "AUD") budgetEur = normalized.budgetMax * 0.60;
      else if (currency === "GBP") budgetEur = normalized.budgetMax * 1.17;

      if (budgetEur < 100) {
        // Micro-budget penalty (<$100 USD / <~92 EUR)
        budgetFitScore = 20;
        budgetExplanation = `Micro-budget project (${currency} ${normalized.budgetMax} ≈ €${Math.round(budgetEur)}); below agency viable margin threshold`;
      } else if (budgetEur >= 50000) {
        // High enterprise budget: only attractive if agency is suitable
        budgetFitScore = agencySuitabilityScore >= 70 ? 95 : 55;
        budgetExplanation = `Enterprise budget (${currency} ${normalized.budgetMax})`;
      } else if (budgetEur >= 5000) {
        budgetFitScore = 90;
        budgetExplanation = `High-value agency project budget (${currency} ${normalized.budgetMax})`;
      } else if (budgetEur >= 1000) {
        budgetFitScore = 80;
        budgetExplanation = `Solid commercial project budget (${currency} ${normalized.budgetMax})`;
      } else if (budgetEur >= 250) {
        budgetFitScore = 70;
        budgetExplanation = `Moderate entry-level budget (${currency} ${normalized.budgetMax})`;
      } else {
        budgetFitScore = 40;
        budgetExplanation = `Small budget (${currency} ${normalized.budgetMax})`;
      }
    } else if (normalized.budgetType === "HOURLY" || classification.intent === "HOURLY_CONTRACT") {
      budgetFitScore = 75;
      budgetExplanation = "Hourly billing contract model";
    }

    // 5. Geographic Eligibility (5%)
    let geographicEligibilityScore = 85;
    if (normalized.countryCode === "GLOBAL" || !normalized.countryCode) {
      geographicEligibilityScore = 100;
    } else if (["DEU", "AUT", "CHE", "USA", "GBR", "NLD", "FRA", "ESP"].includes(normalized.countryCode)) {
      geographicEligibilityScore = 90;
    } else {
      geographicEligibilityScore = 70;
    }

    // 6. Remote Delivery Feasibility (5%)
    let remoteDeliveryFeasibilityScore = 90;
    if (/\b(on-site|onsite|visit|in-person|hardware|locomotive)\b/i.test(text)) {
      remoteDeliveryFeasibilityScore = 25;
    }

    // 7. Platform & Competition Constraints (5%)
    let platformConstraintScore = 75;
    if (normalized.sourceKey === "freelancer-projects") {
      platformConstraintScore = 65; // Highly competitive freelance bidding marketplace
    } else if (classification.intent === "AGENCY_SERVICE_REQUEST") {
      platformConstraintScore = 95; // Direct agency inbound lead
    }

    // 8. Deadline & Freshness (10%)
    let freshnessScore = 80;
    if (normalized.publishedAt) {
      const hoursAgo = (Date.now() - normalized.publishedAt.getTime()) / (1000 * 3600);
      if (hoursAgo <= 6) freshnessScore = 100;
      else if (hoursAgo <= 24) freshnessScore = 90;
      else if (hoursAgo <= 72) freshnessScore = 75;
      else if (hoursAgo <= 168) freshnessScore = 60;
      else freshnessScore = 40;
    }

    // Overall Weighted Score (0 to 100)
    const rawScore =
      0.25 * serviceRelevanceScore +
      0.15 * clientPurchaseIntentScore +
      0.20 * agencySuitabilityScore +
      0.15 * budgetFitScore +
      0.05 * geographicEligibilityScore +
      0.05 * remoteDeliveryFeasibilityScore +
      0.05 * platformConstraintScore +
      0.10 * freshnessScore;

    const overallScore = Math.round(Math.max(0, Math.min(100, rawScore)));

    // Client Credibility & Feasibility compatibility mappings
    let clientCredibilityScore = 55;
    if (normalized.clientVerified) clientCredibilityScore += 25;
    if (normalized.clientDisplayName) clientCredibilityScore += 15;
    if (normalized.clientLocation) clientCredibilityScore += 5;
    clientCredibilityScore = Math.min(100, clientCredibilityScore);

    const skillsFitScore = serviceRelevanceScore;
    const feasibilityScore = Math.round((agencySuitabilityScore + remoteDeliveryFeasibilityScore) / 2);
    const commercialAttractivenessScore = Math.round((clientPurchaseIntentScore + budgetFitScore) / 2);

    let priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT" = "MEDIUM";
    let status: "NEW" | "NEEDS_REVIEW" | "QUALIFIED" | "HIGH_PRIORITY" | "ARCHIVED" = "QUALIFIED";

    if (overallScore >= 80 && agencySuitabilityScore >= 60 && budgetFitScore >= 50) {
      priority = classification.urgency === "URGENT" ? "URGENT" : "HIGH";
      status = "HIGH_PRIORITY";
    } else if (overallScore >= 70 && agencySuitabilityScore >= 50) {
      priority = "HIGH";
      status = "HIGH_PRIORITY";
    } else if (overallScore >= 50) {
      priority = "MEDIUM";
      status = "QUALIFIED";
    } else if (overallScore >= 35) {
      priority = "LOW";
      status = "NEEDS_REVIEW";
    } else {
      priority = "LOW";
      status = "ARCHIVED";
    }

    const explanation = `Score: ${overallScore}/100 | ServiceFit: ${serviceRelevanceScore}/100, Suitability: ${agencySuitabilityScore}/100, Margin: ${budgetFitScore}/100. ${budgetExplanation}. Note: ${suitabilityReason}.`;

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
      serviceRelevanceScore,
      clientPurchaseIntentScore,
      agencySuitabilityScore,
      marginScore: budgetFitScore,
      geographicEligibilityScore,
      remoteDeliveryFeasibilityScore,
      platformConstraintScore,
    };
  }
}

export const projectScoringEngine = new ProjectScoringEngine();
export default projectScoringEngine;
