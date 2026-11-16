import { describe, it, expect } from "vitest";
import { projectIntelligenceClassifier } from "@/modules/project-discovery/classification/classifier";
import { projectScoringEngine } from "@/modules/project-discovery/scoring/scoring-engine";
import { deduplicationService } from "@/modules/project-discovery/deduplication/deduplication-service";
import { RawDiscoveredListing, NormalizedProjectListing } from "@/modules/project-discovery/domain/types";

describe("Global Opportunity Monitoring Engine - Intelligence & Scoring", () => {
  it("classifies German website redesign project correctly", () => {
    const raw: RawDiscoveredListing = {
      sourceKey: "mock-source",
      externalId: "de-01",
      originalUrl: "https://example.de/jobs/01",
      originalTitle: "Webseite Redesign für Zahnarztpraxis",
      originalDescription: "Wir suchen einen Freelancer für den Relaunch unserer Praxis-Webseite mit Online-Terminbuchung und Responsive Design.",
      budgetRaw: "€3,000",
      countryCode: "DE",
      city: "München",
    };
    const norm: NormalizedProjectListing = {
      sourceKey: "mock-source",
      externalId: "de-01",
      originalUrl: "https://example.de/jobs/01",
      originalTitle: raw.originalTitle,
      originalDescription: raw.originalDescription,
      countryCode: "DE",
      requiredSkills: [],
      isEmploymentSignal: false,
      rawMetadata: {},
    };

    const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
    expect(res.isQualifiedProject).toBe(true);
    expect(res.isPermanentEmployment).toBe(false);
    expect(res.serviceCategories).toContain("WEBSITE_REDESIGN");
    expect(res.titleFa).toContain("بازطراحی و ارتقای وبسایت");
    expect(res.summaryFa).toBeDefined();
  });

  it("classifies Persian e-commerce project with high confidence", () => {
    const raw: RawDiscoveredListing = {
      sourceKey: "mock-source",
      externalId: "fa-01",
      originalUrl: "https://example.ir/jobs/01",
      originalTitle: "طراحی فروشگاه اینترنتی لوازم یدکی",
      originalDescription: "نیاز به برنامه‌نویس React و Node.js برای توسعه فروشگاه اینترنتی با درگاه پرداخت شتاب و اتصال به دیتابیس PostgreSQL.",
      budgetRaw: "۵۰,۰۰۰,۰۰۰ تومان",
      countryCode: "IR",
      city: "تهران",
    };
    const norm: NormalizedProjectListing = {
      sourceKey: "mock-source",
      externalId: "fa-01",
      originalUrl: raw.originalUrl,
      originalTitle: raw.originalTitle,
      requiredSkills: [],
      isEmploymentSignal: false,
      rawMetadata: {},
    };

    const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
    expect(res.isQualifiedProject).toBe(true);
    expect(res.serviceCategories).toContain("ECOMMERCE_DEVELOPMENT");
    expect(res.technologies).toContain("React");
    expect(res.technologies).toContain("Node.js");
    expect(res.technologies).toContain("Database");
    expect(res.confidenceScore).toBeGreaterThanOrEqual(0.9);
  });

  it("strictly distinguishes permanent employment vacancy from freelance project", () => {
    const raw: RawDiscoveredListing = {
      sourceKey: "mock-source",
      externalId: "emp-01",
      originalUrl: "https://example.com/jobs/emp1",
      originalTitle: "Full-Time Senior Frontend Engineer (In-house)",
      originalDescription: "Permanent position offering 401k, health insurance, paid vacation, and annual salary.",
      budgetRaw: "$130,000 / year",
    };
    const norm: NormalizedProjectListing = {
      sourceKey: "mock-source",
      externalId: "emp-01",
      originalUrl: raw.originalUrl,
      originalTitle: raw.originalTitle,
      requiredSkills: [],
      isEmploymentSignal: true,
      rawMetadata: {},
    };

    const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
    expect(res.intent).toBe("PERMANENT_EMPLOYMENT_VACANCY");
    expect(res.isQualifiedProject).toBe(false);
    expect(res.isPermanentEmployment).toBe(true);

    // Scoring engine must cap permanent employment at 30 (ARCHIVED)
    const score = projectScoringEngine.calculateScore({ normalized: norm, classification: res });
    expect(score.overallScore).toBeLessThanOrEqual(35);
    expect(score.priority).toBe("LOW");
    expect(score.status).toBe("ARCHIVED");
  });

  it("scores high-value freelance project with verified budget above 80", () => {
    const norm: NormalizedProjectListing = {
      sourceKey: "remotive-projects",
      externalId: "rem-99",
      originalUrl: "https://remotive.com/jobs/99",
      originalTitle: "Contract E-Commerce Web Application (Next.js & Shopify)",
      originalDescription: "Build modern headless e-commerce store with custom API integrations. Contact: client@techretail.com",
      budgetAmount: 6000,
      budgetMax: 6000,
      budgetCurrency: "EUR",
      budgetType: "FIXED",
      clientDisplayName: "Tech Retail Corp",
      clientVerified: true,
      publishedAt: new Date(),
      requiredSkills: ["Next.js", "Shopify", "TypeScript"],
      isEmploymentSignal: false,
      rawMetadata: {},
    };

    const classification = projectIntelligenceClassifier.classifyWithHeuristics(
      {
        sourceKey: norm.sourceKey,
        externalId: norm.externalId,
        originalUrl: norm.originalUrl,
        originalTitle: norm.originalTitle,
      },
      norm
    );

    const score = projectScoringEngine.calculateScore({ normalized: norm, classification });
    expect(score.overallScore).toBeGreaterThanOrEqual(80);
    expect(score.priority).toBe("HIGH");
    expect(score.status).toBe("HIGH_PRIORITY");
    expect(score.skillsFitScore).toBeGreaterThanOrEqual(80);
    expect(score.budgetFitScore).toBeGreaterThanOrEqual(85);
  });

  it("does not reject opportunities with undisclosed budget", () => {
    const norm: NormalizedProjectListing = {
      sourceKey: "upwork-feed",
      externalId: "up-55",
      originalUrl: "https://upwork.com/jobs/55",
      originalTitle: "Need developer for custom booking platform",
      budgetType: "NOT_DISCLOSED",
      requiredSkills: ["React", "API"],
      isEmploymentSignal: false,
      rawMetadata: {},
    };

    const classification = projectIntelligenceClassifier.classifyWithHeuristics(
      {
        sourceKey: norm.sourceKey,
        externalId: norm.externalId,
        originalUrl: norm.originalUrl,
        originalTitle: norm.originalTitle,
      },
      norm
    );

    const score = projectScoringEngine.calculateScore({ normalized: norm, classification });
    expect(score.overallScore).toBeGreaterThanOrEqual(50);
    expect(score.status).not.toBe("ARCHIVED");
    expect(score.budgetFitScore).toBe(50); // neutral baseline
  });

  it("detects and archives developer self-promotion ([For Hire])", () => {
    const raw: RawDiscoveredListing = {
      sourceKey: "reddit-opportunities",
      externalId: "hire-me-01",
      originalUrl: "https://reddit.com/r/forhire/1",
      originalTitle: "[For Hire] Full Stack Web Developer available for your projects ($35/hr)",
      originalDescription: "I am a web developer looking for work. Check out my portfolio and contact me if you need website development.",
    };
    const norm: NormalizedProjectListing = {
      sourceKey: "reddit-opportunities",
      externalId: "hire-me-01",
      originalUrl: raw.originalUrl,
      originalTitle: raw.originalTitle,
      requiredSkills: [],
      isEmploymentSignal: false,
      rawMetadata: {},
    };

    const classification = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
    expect(classification.intent).toBe("SELF_PROMOTION");
    expect(classification.isQualifiedProject).toBe(false);

    const score = projectScoringEngine.calculateScore({ normalized: norm, classification });
    expect(score.overallScore).toBeLessThanOrEqual(25);
    expect(score.priority).toBe("LOW");
    expect(score.status).toBe("ARCHIVED");
  });

  it("detects fixed-price vs hourly contract vs agency requests", () => {
    // Fixed price project
    const rawFixed: RawDiscoveredListing = {
      sourceKey: "freelancer-projects",
      externalId: "fl-fixed-1",
      originalUrl: "https://freelancer.com/projects/1",
      originalTitle: "Build WordPress WooCommerce store with payment gateway",
      originalDescription: "We have a fixed budget for this project. Fixed price $1,200.",
    };
    const normFixed: NormalizedProjectListing = {
      sourceKey: "freelancer-projects",
      externalId: "fl-fixed-1",
      originalUrl: rawFixed.originalUrl,
      originalTitle: rawFixed.originalTitle,
      budgetType: "FIXED",
      budgetAmount: 1200,
      budgetMax: 1200,
      requiredSkills: ["WordPress", "WooCommerce"],
      isEmploymentSignal: false,
      rawMetadata: {},
    };
    const classFixed = projectIntelligenceClassifier.classifyWithHeuristics(rawFixed, normFixed);
    expect(classFixed.intent).toBe("FIXED_PRICE_PROJECT");
    expect(classFixed.isQualifiedProject).toBe(true);

    // Hourly contract
    const rawHourly: RawDiscoveredListing = {
      sourceKey: "freelancer-projects",
      externalId: "fl-hourly-1",
      originalUrl: "https://freelancer.com/projects/2",
      originalTitle: "React Native Developer for mobile app ongoing sprint",
      originalDescription: "Rate is $45 / hour, 20 hours per week.",
    };
    const normHourly: NormalizedProjectListing = {
      sourceKey: "freelancer-projects",
      externalId: "fl-hourly-1",
      originalUrl: rawHourly.originalUrl,
      originalTitle: rawHourly.originalTitle,
      budgetType: "HOURLY",
      budgetAmount: 45,
      requiredSkills: ["React Native"],
      isEmploymentSignal: false,
      rawMetadata: {},
    };
    const classHourly = projectIntelligenceClassifier.classifyWithHeuristics(rawHourly, normHourly);
    expect(classHourly.intent).toBe("HOURLY_CONTRACT");
    expect(classHourly.isQualifiedProject).toBe(true);

    // Agency request
    const rawAgency: RawDiscoveredListing = {
      sourceKey: "reddit-opportunities",
      externalId: "agency-1",
      originalUrl: "https://reddit.com/r/forhire/3",
      originalTitle: "Looking for an agency or dev shop for custom SaaS platform",
      originalDescription: "Seeking digital agency to handle our complete web portal build and maintenance.",
    };
    const normAgency: NormalizedProjectListing = {
      sourceKey: "reddit-opportunities",
      externalId: "agency-1",
      originalUrl: rawAgency.originalUrl,
      originalTitle: rawAgency.originalTitle,
      requiredSkills: [],
      isEmploymentSignal: false,
      rawMetadata: {},
    };
    const classAgency = projectIntelligenceClassifier.classifyWithHeuristics(rawAgency, normAgency);
    expect(classAgency.intent).toBe("AGENCY_SERVICE_REQUEST");
    expect(classAgency.isQualifiedProject).toBe(true);
  });
});

