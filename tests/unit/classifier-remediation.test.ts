import { describe, it, expect } from "vitest";
import { projectIntelligenceClassifier } from "@/modules/project-discovery/classification/classifier";
import { RawDiscoveredListing, NormalizedProjectListing } from "@/modules/project-discovery/domain/types";

function makeListing(
  title: string,
  desc: string,
  options?: {
    sourceKey?: string;
    budgetType?: "FIXED" | "HOURLY" | "RANGE" | "NOT_DISCLOSED";
    budgetAmount?: number;
    budgetMax?: number;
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
    budgetType: options?.budgetType,
    budgetAmount: options?.budgetAmount,
    budgetMax: options?.budgetMax,
    budgetCurrency: options?.budgetCurrency || "USD",
    isEmploymentSignal: options?.isEmploymentSignal || false,
    requiredSkills: [],
    rawMetadata: {},
  };
  return { raw, norm };
}

describe("Classifier Remediation (Phase 4.4 - Rule Engine v2.0)", () => {
  describe("1. Negative Domain & Non-Digital Task Suppression", () => {
    it("suppresses translation tasks even if text mentions websites or documents", () => {
      const { raw, norm } = makeListing(
        "English to German Translation of Website Content",
        "We need a professional native translator to translate 10,000 words of website articles and privacy policy docs from English into German.",
        { budgetType: "FIXED", budgetAmount: 150 }
      );
      const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
      expect(res.intent).toBe("IRRELEVANT");
      expect(res.isQualifiedProject).toBe(false);
      expect(res.relevance).toBe("IRRELEVANT");
      expect(res.reasoning).toContain("NON_DIGITAL_SUPPRESSION");
      expect(res.ruleVersion).toMatch(/^v2\.(0-remediated|1-employment-remediation)$/);
    });

    it("suppresses voiceover and audio narration tasks", () => {
      const { raw, norm } = makeListing(
        "Female French Voice Over for Explainer Video",
        "Looking for a native French voice talent to record a 2-minute audio narration for our product marketing video.",
        { budgetType: "FIXED", budgetAmount: 200 }
      );
      const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
      expect(res.intent).toBe("IRRELEVANT");
      expect(res.isQualifiedProject).toBe(false);
      expect(res.relevance).toBe("IRRELEVANT");
      expect(res.reasoning).toContain("NON_DIGITAL_SUPPRESSION");
    });

    it("suppresses data entry, typing, and virtual assistant tasks", () => {
      const { raw, norm } = makeListing(
        "Fast Typist Needed for PDF to Word Data Entry",
        "Convert scanned documents into Microsoft Word format. High typing speed and copy paste accuracy required.",
        { budgetType: "FIXED", budgetAmount: 80 }
      );
      const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
      expect(res.intent).toBe("IRRELEVANT");
      expect(res.isQualifiedProject).toBe(false);
      expect(res.relevance).toBe("IRRELEVANT");
    });

    it("suppresses physical errands, inspections, and courier tasks", () => {
      const { raw, norm } = makeListing(
        "Document Verification Visit in Munich",
        "Physical in-person visit required to an office address in Munich to take photos of the commercial sign and verify registration.",
        { budgetType: "FIXED", budgetAmount: 60 }
      );
      const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
      expect(res.intent).toBe("IRRELEVANT");
      expect(res.isQualifiedProject).toBe(false);
      expect(res.relevance).toBe("IRRELEVANT");
    });

    it("suppresses academic homework and tutoring assignments", () => {
      const { raw, norm } = makeListing(
        "Help with Calculus II Exam Homework Assignment",
        "Need an online math tutor to solve differential equations and integrals for university homework.",
        { budgetType: "FIXED", budgetAmount: 50 }
      );
      const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
      expect(res.intent).toBe("IRRELEVANT");
      expect(res.isQualifiedProject).toBe(false);
      expect(res.relevance).toBe("IRRELEVANT");
    });

    it("suppresses hardware repair and SIM card field testing tasks", () => {
      const { raw, norm } = makeListing(
        "Field Test SIM Cards and Hardware Testing in Frankfurt",
        "Insert physical SIM cards into phones to measure signal strength and SMS gateway reception.",
        { budgetType: "FIXED", budgetAmount: 120 }
      );
      const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
      expect(res.intent).toBe("IRRELEVANT");
      expect(res.isQualifiedProject).toBe(false);
      expect(res.relevance).toBe("IRRELEVANT");
    });
  });

  describe("2. Insufficient Information Gating", () => {
    it("flags listings under character threshold as INSUFFICIENT_INFORMATION", () => {
      const { raw, norm } = makeListing("need web dev", "");
      const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
      expect(res.intent).toBe("INSUFFICIENT_INFORMATION");
      expect(res.relevance).toBe("INSUFFICIENT_INFORMATION");
      expect(res.commercialActionability).toBe("INSUFFICIENT_DETAILS");
      expect(res.isQualifiedProject).toBe(false);
      expect(res.reasoning).toContain("INSUFFICIENT_INFO");
    });
  });

  describe("3. Contractor Talent Network vs Permanent Employment Disambiguation", () => {
    it("identifies Lemon.io talent network listings as CONTRACTOR_JOB (Individual Only)", () => {
      const { raw, norm } = makeListing(
        "Full-Stack React & Node.js Developer for US Startup",
        "Lemon.io is seeking a senior developer for a 6-month contract role. B2B contract, hourly billing, remote work.",
        {
          sourceKey: "lemon-io",
          clientName: "Lemon.io",
          budgetType: "HOURLY",
          budgetAmount: 45,
        }
      );
      const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
      expect(res.intent).toBe("CONTRACTOR_JOB");
      expect(res.clientIntent).toBe("CONTRACTOR_VACANCY");
      expect(res.commercialActionability).toBe("INDIVIDUAL_ONLY");
      expect(res.isQualifiedProject).toBe(false); // Disqualified for B2B agency outreach
      expect(res.relevance).toBe("RELEVANT");
    });

    it("classifies permanent corporate employment with benefits correctly", () => {
      const { raw, norm } = makeListing(
        "Senior Frontend Engineer (Full-time)",
        "Permanent in-house position offering 401k matching, comprehensive health insurance, annual salary, and 20 days paid vacation.",
        {
          budgetAmount: 135000,
          isEmploymentSignal: true,
        }
      );
      const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
      expect(res.intent).toBe("PERMANENT_EMPLOYMENT_VACANCY");
      expect(res.clientIntent).toBe("EMPLOYMENT");
      expect(res.isPermanentEmployment).toBe(true);
      expect(res.isQualifiedProject).toBe(false);
    });

    it("classifies German Festanstellung with benefits as EMPLOYMENT", () => {
      const { raw, norm } = makeListing(
        "Softwareentwickler Java / Spring Boot (m/w/d)",
        "Wir bieten eine unbefristete Festanstellung in Vollzeit mit attraktivem Gehalt, betrieblicher Altersvorsorge und 30 Tagen Urlaub.",
        {
          isEmploymentSignal: true,
        }
      );
      const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
      expect(res.intent).toBe("PERMANENT_EMPLOYMENT_VACANCY");
      expect(res.clientIntent).toBe("EMPLOYMENT");
      expect(res.isPermanentEmployment).toBe(true);
    });
  });

  describe("4. Genuine Digital Client Requests & Feasibility Gating", () => {
    it("classifies genuine commercial website redesign as ACTIONABLE DIRECT_CLIENT_REQUEST", () => {
      const { raw, norm } = makeListing(
        "Redesign WordPress WooCommerce Online Store",
        "We are looking for a web development partner to redesign our corporate website and WooCommerce store. Budget is $3,500 fixed.",
        {
          budgetType: "FIXED",
          budgetAmount: 3500,
          budgetMax: 3500,
          budgetCurrency: "USD",
        }
      );
      const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
      expect(res.intent).toBe("FIXED_PRICE_PROJECT");
      expect(res.clientIntent).toBe("DIRECT_CLIENT_REQUEST");
      expect(res.relevance).toBe("RELEVANT");
      expect(res.commercialActionability).toBe("ACTIONABLE");
      expect(res.isQualifiedProject).toBe(true);
      expect(res.serviceCategories).toContain("ECOMMERCE_DEVELOPMENT");
      expect(res.serviceCategories).toContain("WEBSITE_REDESIGN");
      expect(res.technologies).toContain("WordPress");
    });

    it("classifies explicit agency service requests with highest priority", () => {
      const { raw, norm } = makeListing(
        "Seeking Digital Agency for Custom SaaS Portal Development",
        "Our logistics firm is looking for an established web agency or dev shop to build our web application platform in Next.js and PostgreSQL.",
        {
          budgetType: "FIXED",
          budgetAmount: 15000,
        }
      );
      const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
      expect(res.intent).toBe("AGENCY_SERVICE_REQUEST");
      expect(res.clientIntent).toBe("DIRECT_CLIENT_REQUEST");
      expect(res.relevance).toBe("RELEVANT");
      expect(res.commercialActionability).toBe("ACTIONABLE");
      expect(res.isQualifiedProject).toBe(true);
      expect(res.intentScore).toBeGreaterThanOrEqual(90);
    });

    it("flags micro-budget projects (<$100 USD) as MICRO_BUDGET_INFEASIBLE", () => {
      const { raw, norm } = makeListing(
        "Build Full Mobile App in Flutter and Firebase",
        "Need complete mobile app with backend, payment integration, push notifications, and admin dashboard.",
        {
          budgetType: "FIXED",
          budgetAmount: 30,
          budgetMax: 30,
          budgetCurrency: "USD",
        }
      );
      const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
      expect(res.intent).toBe("FIXED_PRICE_PROJECT");
      expect(res.clientIntent).toBe("DIRECT_CLIENT_REQUEST");
      expect(res.relevance).toBe("RELEVANT");
      expect(res.commercialActionability).toBe("MICRO_BUDGET_INFEASIBLE");
      expect(res.isQualifiedProject).toBe(false); // Disqualified from qualified queue due to infeasibility
    });
  });

  describe("5. Public Tenders & German / French / Persian Multilingual Handling", () => {
    it("identifies EU TED and public procurement tenders", () => {
      const { raw, norm } = makeListing(
        "TED Procurement: Entwicklung eines Bürgerservice-Portals",
        "Ausschreibung der Stadtwerke für Konzeption und Softwareentwicklung eines kommunalen Serviceportals gem. EU-Vergaberichtlinien.",
        {
          sourceKey: "eu-ted-tenders",
        }
      );
      const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
      expect(res.intent).toBe("PUBLIC_TENDER");
      expect(res.clientIntent).toBe("PUBLIC_TENDER");
      expect(res.commercialActionability).toBe("PROCUREMENT_BARRIERS");
      expect(res.relevance).toBe("RELEVANT");
    });

    it("correctly handles German web development request", () => {
      const { raw, norm } = makeListing(
        "Webseite Entwicklung für Handwerksbetrieb in Berlin",
        "Wir suchen einen Webdesigner für die Neugestaltung unserer Handwerker-Homepage mit Responsive Design und Kontaktformular.",
        {
          budgetType: "FIXED",
          budgetAmount: 2200,
        }
      );
      const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
      expect(res.isQualifiedProject).toBe(true);
      expect(res.clientIntent).toBe("DIRECT_CLIENT_REQUEST");
      expect(res.commercialActionability).toBe("ACTIONABLE");
    });

    it("correctly handles Persian e-commerce request", () => {
      const { raw, norm } = makeListing(
        "طراحی فروشگاه اینترنتی پوشاک با وردپرس و ووکامرس",
        "نیازمند برنامه‌نویس مسلط به وردپرس و ووکامرس جهت راه‌اندازی فروشگاه اینترنتی با درگاه پرداخت بانکی و پنل پیامکی.",
        {
          budgetType: "FIXED",
          budgetAmount: 40000000,
          budgetCurrency: "IRR",
        }
      );
      const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
      expect(res.isQualifiedProject).toBe(true);
      expect(res.relevance).toBe("RELEVANT");
      expect(res.serviceCategories).toContain("ECOMMERCE_DEVELOPMENT");
    });

    it("correctly handles French web app request", () => {
      const { raw, norm } = makeListing(
        "Développement d'une application web de gestion de stocks",
        "Nous recherchons un développeur full stack React et Node.js pour créer une plateforme SaaS de gestion d'inventaire.",
        {
          budgetType: "FIXED",
          budgetAmount: 5000,
          budgetCurrency: "EUR",
        }
      );
      const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
      expect(res.isQualifiedProject).toBe(true);
      expect(res.relevance).toBe("RELEVANT");
      expect(res.clientIntent).toBe("DIRECT_CLIENT_REQUEST");
      expect(res.commercialActionability).toBe("ACTIONABLE");
    });
  });

  describe("6. Self-Promotion & General Discussion Detection", () => {
    it("detects developer self-promotion ([For Hire])", () => {
      const { raw, norm } = makeListing(
        "[For Hire] Senior Fullstack Developer available for projects",
        "I am a developer with 7 years of experience in React, Node, and Python. Check my portfolio and hire me.",
        {}
      );
      const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
      expect(res.intent).toBe("SELF_PROMOTION");
      expect(res.clientIntent).toBe("SELF_PROMOTION");
      expect(res.relevance).toBe("IRRELEVANT");
      expect(res.isQualifiedProject).toBe(false);
    });

    it("detects community discussion and questions", () => {
      const { raw, norm } = makeListing(
        "How to structure Next.js 14 App Router project?",
        "Discussion: what do you think is the best directory structure for a large enterprise Next.js application?",
        {}
      );
      const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
      expect(res.intent).toBe("GENERAL_DISCUSSION");
      expect(res.clientIntent).toBe("GENERAL_DISCUSSION");
      expect(res.relevance).toBe("IRRELEVANT");
      expect(res.isQualifiedProject).toBe(false);
    });
  });
});
