import { describe, it, expect } from "vitest";
import {
  calculateBusinessOpportunityScore,
  calculateProjectFitScore,
} from "../../src/modules/scoring/opportunity-scoring";

describe("Opportunity Scoring Unit Tests (V2 Dual-Engine)", () => {
  describe("Engine A: Business Opportunity Scoring", () => {
    it("assigns high service fit and high opportunity score to business without a website but with contacts", () => {
      const result = calculateBusinessOpportunityScore({
        hasWebsite: false,
        hasPhone: true,
        hasEmail: true,
        hasAddress: true,
        hasSocialChannels: true,
      });

      expect(result.opportunityScore).toBeGreaterThanOrEqual(75);
      expect(result.serviceFitScore).toBeGreaterThanOrEqual(90);
      expect(result.websiteQualityScore).toBe(0);
      expect(result.explanation).toContain("فاقد وب‌سایت");
    });

    it("MANDATORY REGRESSION: business with no website and NO usable contact method scores strictly below 40", () => {
      const result = calculateBusinessOpportunityScore({
        hasWebsite: false,
        hasPhone: false,
        hasEmail: false,
        hasAddress: false,
        hasSocialChannels: false,
      });

      expect(result.opportunityScore).toBeLessThan(40);
      expect(result.contactabilityScore).toBe(0);
      expect(result.explanation).toContain("فاقد هرگونه کانال ارتباطی مستقیم");
    });

    it("MANDATORY REGRESSION: physical address alone is NOT treated as a direct contact method (scores strictly below 40)", () => {
      const result = calculateBusinessOpportunityScore({
        hasWebsite: false,
        hasPhone: false,
        hasEmail: false,
        hasAddress: true, // Physical street address only
        hasSocialChannels: false,
      });

      expect(result.opportunityScore).toBeLessThan(40);
      expect(result.contactabilityScore).toBe(0);
      expect(result.explanation).toContain("نشانی فیزیکی به عنوان راه تماس مستقیم منظور نمی‌شود");
    });

    it("MANDATORY REGRESSION: unknown website status must NOT be treated as confirmed website absence", () => {
      const result = calculateBusinessOpportunityScore({
        hasWebsite: undefined,
        websiteStatus: "UNKNOWN",
        hasPhone: true,
        hasEmail: true,
        hasAddress: true,
      });

      // Must be a moderate score, not inflated to 90+
      expect(result.opportunityScore).toBeLessThan(75);
      expect(result.opportunityScore).toBeGreaterThanOrEqual(45);
      expect(result.serviceFitScore).toBe(50);
      expect(result.websiteQualityScore).toBe(50);
      expect(result.explanation).toContain("وضعیت وب‌سایت هنوز نامشخص است");
    });

    it("evaluates broken elements on an existing website as a strong redesign opportunity", () => {
      const result = calculateBusinessOpportunityScore({
        hasWebsite: true,
        hasPhone: true,
        hasEmail: false,
        hasAddress: true,
        auditScores: {
          performanceScore: 35,
          seoScore: 40,
          accessibilityScore: 50,
          bestPracticesScore: 45,
          hasBrokenElements: true,
        },
      });

      expect(result.opportunityScore).toBeGreaterThanOrEqual(55);
      expect(result.serviceFitScore).toBeGreaterThanOrEqual(85);
      expect(result.websiteQualityScore).toBeLessThan(50);
    });

    it("assigns lower opportunity score to a business that already has an excellent website", () => {
      const result = calculateBusinessOpportunityScore({
        hasWebsite: true,
        hasPhone: true,
        hasEmail: true,
        hasAddress: true,
        auditScores: {
          performanceScore: 98,
          seoScore: 95,
          accessibilityScore: 95,
          bestPracticesScore: 95,
          hasBrokenElements: false,
          hasEcommerceSignals: true,
        },
      });

      expect(result.opportunityScore).toBeLessThan(60);
      expect(result.websiteQualityScore).toBeGreaterThan(90);
    });
  });

  describe("Engine B: Project Fit Scoring", () => {
    it("scores high fit when project requires core agency skills (Next.js, React, TypeScript)", () => {
      const result = calculateProjectFitScore({
        title: "Senior Full-Stack Next.js & React Developer for Enterprise Portal",
        description: "Looking for an expert team with Next.js, TypeScript, PostgreSQL, and Tailwind CSS",
        requiredSkills: ["Next.js", "React", "TypeScript", "Node.js"],
        budgetMin: 8000,
        budgetMax: 15000,
        currency: "EUR",
        budgetType: "RANGE",
        clientVerified: true,
        clientLocation: "Germany",
        listingStatus: "OPEN",
        postedDate: new Date(),
      });

      expect(result.projectFitScore).toBeGreaterThanOrEqual(75);
      expect(result.skillsFitScore).toBeGreaterThanOrEqual(85);
      expect(result.clientCredibilityScore).toBeGreaterThanOrEqual(80);
      expect(result.freshnessScore).toBeGreaterThanOrEqual(90);
      expect(result.explanation.toLowerCase()).toContain("next.js");
    });

    it("penalizes expired listings and unknown non-web technologies", () => {
      const twoMonthsAgo = new Date();
      twoMonthsAgo.setDate(twoMonthsAgo.getDate() - 60);

      const result = calculateProjectFitScore({
        title: "Legacy Cobol Maintenance",
        description: "Maintain mainframe systems",
        requiredSkills: ["COBOL", "Fortran"],
        budgetMin: 500,
        listingStatus: "CLOSED",
        postedDate: twoMonthsAgo,
      });

      expect(result.projectFitScore).toBeLessThan(40);
      expect(result.freshnessScore).toBe(0);
      expect(result.skillsFitScore).toBeLessThan(30);
    });
  });
});
