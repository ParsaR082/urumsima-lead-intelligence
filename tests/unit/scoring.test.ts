import { describe, it, expect } from "vitest";
import { calculateOpportunityScore } from "@/modules/ai-scoring/scoring";

describe("Deterministic Scoring Formula", () => {
  it("scores businesses without a website proportionally to business potential and service fit", () => {
    const result = calculateOpportunityScore({
      hasWebsite: false,
      hasPhone: true,
      hasEmail: true,
      hasAddress: true,
      rating: 4.5,
      reviewCount: 30,
    });

    expect(result.websiteQualityScore).toBe(0);
    expect(result.serviceFitScore).toBe(85); // High fit for building a new website
    expect(result.businessPotentialScore).toBeGreaterThanOrEqual(70);
    expect(result.opportunityScore).toBeGreaterThanOrEqual(70);
    expect(result.explanation).toContain("فاقد وب‌سایت است");
  });

  it("scores businesses with broken or slow website with high urgency for redesign", () => {
    const result = calculateOpportunityScore({
      hasWebsite: true,
      hasPhone: true,
      hasEmail: true,
      hasAddress: true,
      auditScores: {
        performanceScore: 30,
        seoScore: 40,
        accessibilityScore: 40,
        bestPracticesScore: 50,
        hasBrokenElements: true,
      },
    });

    // Lower website quality (e.g. ~20) produces higher redesign urgency
    expect(result.websiteQualityScore).toBeLessThan(40);
    expect(result.serviceFitScore).toBe(90);
    expect(result.opportunityScore).toBeGreaterThanOrEqual(65);
    expect(result.explanation).toContain("بازطراحی");
  });

  it("does not award maximum opportunity score blindly without legitimate contact signals", () => {
    const result = calculateOpportunityScore({
      hasWebsite: false,
      hasPhone: false,
      hasEmail: false,
      hasAddress: false,
      reviewCount: 0,
    });

    // Low commercial legitimacy signals
    expect(result.businessPotentialScore).toBeLessThan(50);
    expect(result.opportunityScore).toBeLessThan(60);
  });
});

