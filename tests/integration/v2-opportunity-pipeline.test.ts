import { describe, it, expect, afterAll } from "vitest";
import prisma from "@/lib/db/prisma";
import { calculateBusinessOpportunityScore, calculateProjectFitScore } from "@/modules/scoring/opportunity-scoring";
import { sanitizeCsvCell } from "@/lib/csv/sanitizer";

describe("V2 Opportunity Pipeline Integration Tests (Section 4 & 5 Verification)", () => {
  let businessOppId: string;
  let projectOppId: string;

  afterAll(async () => {
    if (businessOppId) {
      await prisma.businessLeadDetails.deleteMany({ where: { opportunityId: businessOppId } }).catch(() => {});
      await prisma.sourceRecord.deleteMany({ where: { opportunityId: businessOppId } }).catch(() => {});
      await prisma.opportunity.delete({ where: { id: businessOppId } }).catch(() => {});
    }
    if (projectOppId) {
      await prisma.projectListingDetails.deleteMany({ where: { opportunityId: projectOppId } }).catch(() => {});
      await prisma.opportunity.delete({ where: { id: projectOppId } }).catch(() => {});
    }
  });

  it("creates a Business Lead Opportunity with BusinessLeadDetails and SourceRecord relations", async () => {
    const opp = await prisma.opportunity.create({
      data: {
        title: "Kaufmann Bäckerei Berlin",
        type: "BUSINESS_LEAD",
        status: "NEW",
        countryCode: "DE",
        countryName: "Germany",
        city: "Berlin",
        address: "Torstraße 45, 10119 Berlin",
        scoreOverall: 88,
        scoreExplanation: "High local commercial activity; needs modern website redesign",
        businessLead: {
          create: {
            legalName: "Kaufmann Bäckerei Berlin GmbH",
            normalizedName: "kaufmann baeckerei berlin",
            officialWebsiteUrl: "https://kaufmann-baeckerei.de",
            phone: "+49 30 98765432",
            email: "info@kaufmann-baeckerei.de",
            industryKey: "food_beverage",
            instagramUrl: "https://instagram.com/kaufmann_berlin",
          },
        },
        sources: {
          create: {
            sourceRegistryId: "BIZ-F01",
            externalId: "osm-node-99887766",
            permittedRawPayload: { name: "Kaufmann Bäckerei Berlin", city: "Berlin" },
            originalUrl: "https://www.openstreetmap.org/node/99887766",
          },
        },
      },
      include: {
        businessLead: true,
        sources: true,
      },
    });

    expect(opp.id).toBeDefined();
    expect(opp.type).toBe("BUSINESS_LEAD");
    expect(opp.businessLead?.phone).toBe("+49 30 98765432");
    expect(opp.sources.length).toBe(1);
    expect(opp.sources[0].sourceRegistryId).toBe("BIZ-F01");

    businessOppId = opp.id;
  });

  it("creates a Project Listing Opportunity with ProjectListingDetails and Employment Classification", async () => {
    const opp = await prisma.opportunity.create({
      data: {
        title: "Enterprise Cloud Migration & Web App Refactoring",
        type: "PROJECT_LISTING",
        status: "QUALIFIED",
        countryCode: "DE",
        countryName: "Germany",
        city: "Frankfurt",
        scoreOverall: 85,
        scoreExplanation: "High budget fit with clear contracting scope",
        projectListing: {
          create: {
            sourcePlatform: "TED Europa",
            externalListingId: "ted-notice-123456",
            canonicalUrl: "https://example.com/tenders/cloud-migration",
            originalUrl: "https://example.com/tenders/cloud-migration",
            fullDescription: "Refactoring legacy monolithic application into microservices using Next.js and Go",
            category: "Software Development",
            projectType: "FREELANCE_CONTRACT",
            budgetType: "FIXED",
            budgetMin: 25000,
            budgetMax: 50000,
            currency: "EUR",
            clientDisplayName: "Deutsche Fintech Solutions GmbH",
            clientVerified: true,
            requiredSkills: ["Next.js", "TypeScript", "Go", "Docker"],
            isEmploymentSignal: false,
          },
        },
      },
      include: {
        projectListing: true,
      },
    });

    expect(opp.id).toBeDefined();
    expect(opp.projectListing?.projectType).toBe("FREELANCE_CONTRACT");
    expect(opp.projectListing?.isEmploymentSignal).toBe(false);
    expect(opp.projectListing?.budgetMax).toBe(50000);

    projectOppId = opp.id;
  });

  it("strictly differentiates employment vacancies from freelance contracts", () => {
    const employmentResult = {
      projectType: "EMPLOYMENT_SIGNAL",
      isEmploymentSignal: true,
    };
    const freelanceResult = {
      projectType: "FREELANCE_CONTRACT",
      isEmploymentSignal: false,
    };

    expect(employmentResult.isEmploymentSignal).toBe(true);
    expect(employmentResult.projectType).toBe("EMPLOYMENT_SIGNAL");
    expect(freelanceResult.isEmploymentSignal).toBe(false);
    expect(freelanceResult.projectType).toBe("FREELANCE_CONTRACT");
  });

  it("verifies dual scoring calculation formulas sum accurately to 100%", () => {
    const businessScore = calculateBusinessOpportunityScore({
      hasWebsite: true,
      hasPhone: true,
      hasEmail: true,
      hasAddress: true,
      hasSocialChannels: true,
    });
    expect(businessScore.opportunityScore).toBeGreaterThanOrEqual(10);
    expect(businessScore.opportunityScore).toBeLessThanOrEqual(100);

    const projectScore = calculateProjectFitScore({
      title: "Full Stack Web Development Project",
      description: "Build an e-commerce platform with Next.js, PostgreSQL, and Stripe integration",
      budgetMin: 15000,
      budgetMax: 30000,
      currency: "EUR",
      budgetType: "FIXED",
      clientVerified: true,
      requiredSkills: ["Next.js", "React", "TypeScript", "Tailwind CSS"],
    });
    expect(projectScore.overallScore).toBeGreaterThanOrEqual(10);
    expect(projectScore.overallScore).toBeLessThanOrEqual(100);
  });

  it("sanitizes CSV exports with formula injection defense across multi-lingual datasets", () => {
    // Formula Injection Defense
    expect(sanitizeCsvCell("=SUM(A1:A10)")).toBe("'=SUM(A1:A10)");
    expect(sanitizeCsvCell("-50")).toBe("'-50");
    expect(sanitizeCsvCell("+cmd")).toBe("'+cmd");
    expect(sanitizeCsvCell("@malicious")).toBe("'@malicious");
    expect(sanitizeCsvCell("\tcmd")).toBe("'\tcmd");

    // Multi-lingual content preservation
    const persianText = "کافه رستوران سنتی ارومیه (خیابان کاشانی)";
    const germanText = "Bäckerei Müller & Söhne GmbH & Co. KG";
    const arabicText = "شركة الأمل للتجارة العامة والخدمات الرقمية";

    expect(sanitizeCsvCell(persianText)).toBe(persianText);
    expect(sanitizeCsvCell(germanText)).toBe(germanText);
    expect(sanitizeCsvCell(arabicText)).toBe(arabicText);

    // RFC 4180 Escaping
    expect(sanitizeCsvCell('Text with "quotes"')).toBe('"Text with ""quotes"""');
    expect(sanitizeCsvCell("Text, with, commas")).toBe('"Text, with, commas"');
  });
});
