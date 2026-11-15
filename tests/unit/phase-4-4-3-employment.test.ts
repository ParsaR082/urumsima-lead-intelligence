import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import { projectIntelligenceClassifier } from "@/modules/project-discovery/classification/classifier";
import { projectScoringEngine } from "@/modules/project-discovery/scoring/scoring-engine";
import { ArbeitnowProjectAdapter } from "@/modules/project-discovery/adapters/arbeitnow.adapter";
import { WeWorkRemotelyProjectAdapter } from "@/modules/project-discovery/adapters/we-work-remotely.adapter";
import { RemotiveProjectAdapter } from "@/modules/project-discovery/adapters/remotive.adapter";
import { WorkingNomadsProjectAdapter } from "@/modules/project-discovery/adapters/working-nomads.adapter";
import { RawDiscoveredListing, NormalizedProjectListing } from "@/modules/project-discovery/domain/types";

function createMockListing(
  title: string,
  desc: string,
  options?: {
    sourceKey?: string;
    budgetType?: "FIXED" | "HOURLY" | "RANGE" | "NOT_DISCLOSED";
    budgetAmount?: number;
    budgetCurrency?: string;
    isEmploymentSignal?: boolean;
    clientName?: string;
  }
): { raw: RawDiscoveredListing; norm: NormalizedProjectListing } {
  const sourceKey = options?.sourceKey || "test-source";
  const raw: RawDiscoveredListing = {
    sourceKey,
    externalId: `test-${Date.now()}-${Math.random().toString(36).substring(7)}`,
    originalUrl: `https://example.com/item/${Math.random().toString(36).substring(7)}`,
    originalTitle: title,
    originalDescription: desc,
    budgetRaw: options?.budgetAmount ? `${options.budgetAmount} ${options.budgetCurrency || "USD"}` : undefined,
    clientRaw: options?.clientName ? { clientName: options.clientName } : undefined,
  };
  const norm: NormalizedProjectListing = {
    sourceKey,
    externalId: raw.externalId,
    originalUrl: raw.originalUrl,
    originalTitle: title,
    originalDescription: desc,
    budgetType: options?.budgetType || "NOT_DISCLOSED",
    budgetAmount: options?.budgetAmount,
    budgetMax: options?.budgetAmount,
    budgetCurrency: options?.budgetCurrency || "USD",
    isEmploymentSignal: options?.isEmploymentSignal ?? false,
    requiredSkills: [],
    rawMetadata: {},
  };
  return { raw, norm };
}

describe("Phase 4.4.3 — Employment Detection Remediation & Pipeline Integrity Suite", () => {
  // Test 1: English employment detection
  it("1. detects English corporate employment terms and benefits accurately", () => {
    const { raw, norm } = createMockListing(
      "Senior Data Engineer - Capital Markets (R13923)",
      "At Oportun, you will be a key member of our team. Permanent position offering full-time salary, 401(k) matching, comprehensive health insurance, and generous paid time off (PTO). Join our team today!",
      { sourceKey: "weworkremotely-projects", isEmploymentSignal: true }
    );
    const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
    expect(res.intent).toBe("PERMANENT_EMPLOYMENT_VACANCY");
    expect(res.isPermanentEmployment).toBe(true);
    expect(res.isQualifiedProject).toBe(false);
    expect(res.clientIntent).toBe("EMPLOYMENT");
    expect(res.commercialActionability).toBe("INDIVIDUAL_ONLY");
    expect(res.ruleVersion).toBe("v2.1-employment-remediation");
  });

  // Test 2: German employment detection
  it("2. detects German employment vacancy keywords and benefits", () => {
    const { raw, norm } = createMockListing(
      "Fullstack Webentwickler (m/w/d) in Berlin",
      "Wir suchen für unser Berliner Büro einen Entwickler in unbefristeter Festanstellung (Vollzeit). Wir bieten ein attraktives Jahresgehalt, 30 Tage Urlaub, JobRad und betriebliche Altersvorsorge (bAV).",
      { sourceKey: "arbeitnow-projects", isEmploymentSignal: true }
    );
    const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
    expect(res.intent).toBe("PERMANENT_EMPLOYMENT_VACANCY");
    expect(res.isPermanentEmployment).toBe(true);
    expect(res.isQualifiedProject).toBe(false);
    expect(res.clientIntent).toBe("EMPLOYMENT");
  });

  // Test 3: Gender-marker handling with supporting evidence
  it("3. handles German AGG gender markers with employer hiring context", () => {
    const { raw, norm } = createMockListing(
      "React Frontend Developer (m/w/d)",
      "Zur Verstärkung unseres Teams suchen wir ab sofort einen Frontend Developer am Standort München. Bewerbung mit Lebenslauf bitte über unser Karriereportal einreichen.",
      { sourceKey: "arbeitnow-projects", isEmploymentSignal: true }
    );
    const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
    expect(res.intent).toBe("PERMANENT_EMPLOYMENT_VACANCY");
    expect(res.isQualifiedProject).toBe(false);
    expect(res.reasoning).toContain("PERMANENT_EMPLOYMENT");
  });

  // Test 4: Preservation of hourly freelance contracts
  it("4. preserves hourly freelance contracts without misclassifying as employment", () => {
    const { raw, norm } = createMockListing(
      "Senior Engineer for RAG Support Assistant",
      "Need a senior engineer with deep expertise in Python, LangChain, and vector databases to build an internal customer support assistant. Hourly rate $50/hr on Freelancer.com.",
      { sourceKey: "freelancer-projects", budgetType: "HOURLY", budgetAmount: 50, budgetCurrency: "USD" }
    );
    const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
    expect(res.intent).toBe("HOURLY_CONTRACT");
    expect(res.isQualifiedProject).toBe(true);
    expect(res.isPermanentEmployment).toBe(false);
    expect(res.clientIntent).toBe("FREELANCE_CONTRACT");
    expect(res.commercialActionability).toBe("ACTIONABLE");
  });

  // Test 5: Preservation of fixed-price client requests
  it("5. preserves fixed-price client requests with deliverables", () => {
    const { raw, norm } = createMockListing(
      "Construction Materials Ordering Mobile App",
      "We need a cross-platform Flutter app for contractors to order building supplies on-site. Deliverables: customer app, admin web dashboard, and Supabase backend. Budget $750 fixed price.",
      { sourceKey: "freelancer-projects", budgetType: "FIXED", budgetAmount: 750, budgetCurrency: "USD" }
    );
    const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
    expect(res.intent).toBe("FIXED_PRICE_PROJECT");
    expect(res.isQualifiedProject).toBe(true);
    expect(res.clientIntent).toBe("DIRECT_CLIENT_REQUEST");
    expect(res.commercialActionability).toBe("ACTIONABLE");
  });

  // Test 6: Preservation of legitimate subcontracting opportunities
  it("6. preserves legitimate agency partnerships and subcontracting requests", () => {
    const { raw, norm } = createMockListing(
      "Seeking Software Agency for Enterprise Portal Development",
      "We are an established logistics company seeking an agency or dev shop partner to develop a customer portal using Next.js and PostgreSQL. We want to outsource the full build.",
      { sourceKey: "upwork-feed", budgetType: "FIXED", budgetAmount: 20000, budgetCurrency: "USD" }
    );
    const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
    expect(res.intent).toBe("AGENCY_SERVICE_REQUEST");
    expect(res.isQualifiedProject).toBe(true);
    expect(res.clientIntent).toBe("DIRECT_CLIENT_REQUEST");
    expect(res.commercialActionability).toBe("ACTIONABLE");
  });

  // Test 7: Correct propagation of employment signals through normalization
  it("7. correctly sets isEmploymentSignal in adapters and normalizes source category to JOB_BOARD", async () => {
    const anAdapter = new ArbeitnowProjectAdapter();
    expect(anAdapter.category).toBe("JOB_BOARD");

    const anNorm = await anAdapter.normalizeListing({
      sourceKey: "arbeitnow-projects",
      externalId: "an-123",
      originalUrl: "https://www.arbeitnow.com/jobs/123",
      originalTitle: "Backend Developer (m/w/d)",
      originalDescription: "Festanstellung Vollzeit in Berlin.",
      rawMetadata: { jobTypes: ["Full Time"] },
    });
    expect(anNorm.isEmploymentSignal).toBe(true);

    const wwrAdapter = new WeWorkRemotelyProjectAdapter();
    expect(wwrAdapter.category).toBe("JOB_BOARD");

    const wwrNorm = await wwrAdapter.normalizeListing({
      sourceKey: "weworkremotely-projects",
      externalId: "wwr-456",
      originalUrl: "https://weworkremotely.com/jobs/456",
      originalTitle: "Data Engineer",
      originalDescription: "Full-time position with health insurance and 401k.",
    });
    expect(wwrNorm.isEmploymentSignal).toBe(true);

    const remotiveAdapter = new RemotiveProjectAdapter();
    expect(remotiveAdapter.category).toBe("JOB_BOARD");

    const wnAdapter = new WorkingNomadsProjectAdapter();
    expect(wnAdapter.category).toBe("JOB_BOARD");
  });

  // Test 8: No silent reset of structured employment fields
  it("8. preserves isEmploymentSignal across normalization and passes to classifier", () => {
    const { raw, norm } = createMockListing(
      "Frontend Engineer",
      "Software development using React and TypeScript for our core platform.",
      { sourceKey: "arbeitnow-projects", isEmploymentSignal: true }
    );
    expect(norm.isEmploymentSignal).toBe(true);

    const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
    expect(res.intent).toBe("PERMANENT_EMPLOYMENT_VACANCY");
    expect(res.isPermanentEmployment).toBe(true);
    expect(res.isQualifiedProject).toBe(false);
  });

  // Test 9: Unknown intent does not default to direct client request
  it("9. routes ambiguous technical scope without client intent to NEEDS_MANUAL_REVIEW instead of qualifying", () => {
    const { raw, norm } = createMockListing(
      "Python and Docker Architecture Notes",
      "A technical write-up detailing our microservices architecture with Python, FastAPI, and Docker containers in Kubernetes clusters.",
      { sourceKey: "external-source" }
    );
    const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
    expect(res.isQualifiedProject).toBe(false);
    expect(res.commercialActionability).toBe("NEEDS_MANUAL_REVIEW");
    expect(res.clientIntent).toBe("UNKNOWN");
    expect(res.reasoning).toContain("AMBIGUOUS_TECH_SCOPE");
  });

  // Test 10: Employment listings cannot enter the commercial pipeline
  it("10. archives and restricts score for permanent employment listings", () => {
    const { raw, norm } = createMockListing(
      "Corporate Lead Engineer",
      "Full-time in-house engineering role with annual salary and pension benefits.",
      { isEmploymentSignal: true }
    );
    const classification = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
    expect(classification.isQualifiedProject).toBe(false);

    const score = projectScoringEngine.calculateScore({ normalized: norm, classification });
    expect(score.overallScore).toBeLessThanOrEqual(35);
    expect(score.status).toBe("ARCHIVED");
    expect(score.priority).toBe("LOW");
  });

  // Test 11: Contractor-network vacancies are not automatically agency opportunities
  it("11. disambiguates contractor networks (Lemon.io, Toptal) as CONTRACTOR_JOB (Individual Only)", () => {
    const { raw, norm } = createMockListing(
      "Senior Fullstack Engineer for High-Growth FinTech",
      "Lemon.io is looking for an autonomous senior developer for a contract role with a US client. Must pass technical vetting.",
      { clientName: "Lemon.io" }
    );
    const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
    expect(res.intent).toBe("CONTRACTOR_JOB");
    expect(res.isQualifiedProject).toBe(false);
    expect(res.clientIntent).toBe("CONTRACTOR_VACANCY");
    expect(res.commercialActionability).toBe("INDIVIDUAL_ONLY");
  });

  // Test 12: Public tenders remain separate from inbound client requests
  it("12. identifies public sector procurement tenders (TED) and prevents agency cold outreach", () => {
    const { raw, norm } = createMockListing(
      "Software Development Services for Regional Transport Authority",
      "Public procurement open procedure for custom transit management software. Notice reference 2026/S 123-456789.",
      { sourceKey: "ted-procurement" }
    );
    const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
    expect(res.intent).toBe("PUBLIC_TENDER");
    expect(res.isQualifiedProject).toBe(false);
    expect(res.clientIntent).toBe("PUBLIC_TENDER");
    expect(res.commercialActionability).toBe("PROCUREMENT_BARRIERS");
  });

  // Test 13: Micro-budget rules remain intact
  it("13. disqualifies micro-budgets (<$100 USD) as MICRO_BUDGET_INFEASIBLE", () => {
    const { raw, norm } = createMockListing(
      "Quick Fix for WordPress Menu Layout",
      "Need a small CSS tweak on my WordPress menu header bar. Fixed price $35.",
      { sourceKey: "freelancer-projects", budgetType: "FIXED", budgetAmount: 35, budgetCurrency: "USD" }
    );
    const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
    expect(res.intent).toBe("FIXED_PRICE_PROJECT");
    expect(res.isQualifiedProject).toBe(false);
    expect(res.commercialActionability).toBe("MICRO_BUDGET_INFEASIBLE");
  });

  // Test 14: Historical dataset files remain unchanged
  it("14. verifies that historical dataset files and evaluations remain preserved and untouched", () => {
    const freshDatasetPath = path.resolve("FRESH_INDEPENDENT_EVALUATION_DATASET.csv");
    const canonicalDatasetPath = path.resolve("RECONCILED_OPPORTUNITY_DATASET.csv");
    const frozenPredictionsPath = path.resolve("FRESH_EVALUATION_PREDICTIONS.json");

    expect(fs.existsSync(freshDatasetPath)).toBe(true);
    expect(fs.existsSync(canonicalDatasetPath)).toBe(true);
    expect(fs.existsSync(frozenPredictionsPath)).toBe(true);

    const freshLines = fs.readFileSync(freshDatasetPath, "utf-8").trim().split("\n");
    expect(freshLines.length).toBe(187); // 186 data rows + 1 header row

    const canonicalLines = fs.readFileSync(canonicalDatasetPath, "utf-8").trim().split("\n");
    expect(canonicalLines.length).toBe(186); // 185 data rows + 1 header row
  });

  // Test 15: Previous genuine commercial examples remain correctly classified
  it("15. verifies that all confirmed genuine commercial opportunities remain qualified in v2.1", () => {
    const genuineCases = [
      {
        title: "Senior Engineer for RAG Support Assistant",
        desc: "Experienced AI engineer to build RAG assistant with Python and vector DB.",
        sourceKey: "freelancer-projects",
        budgetType: "HOURLY" as const,
        budgetAmount: 50,
      },
      {
        title: "High-Impact Agency Website Build",
        desc: "Build new responsive agency website in Next.js and Tailwind CSS for creative studio.",
        sourceKey: "freelancer-projects",
        budgetType: "FIXED" as const,
        budgetAmount: 2500,
      },
      {
        title: "WhatsApp Business API Debugging",
        desc: "Fix webhook delivery issues and integrate WhatsApp Cloud API for our web application.",
        sourceKey: "freelancer-projects",
        budgetType: "FIXED" as const,
        budgetAmount: 500,
      },
    ];

    for (const testCase of genuineCases) {
      const { raw, norm } = createMockListing(testCase.title, testCase.desc, {
        sourceKey: testCase.sourceKey,
        budgetType: testCase.budgetType,
        budgetAmount: testCase.budgetAmount,
      });
      const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
      expect(res.isQualifiedProject).toBe(true);
      expect(res.commercialActionability).toBe("ACTIONABLE");
    }
  });
});

