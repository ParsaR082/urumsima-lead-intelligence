import { ProjectProviderAdapter } from "./base";
import { ProviderSearchOptions, NormalizedProjectResult, SourceHealthCheckResult } from "../types";

export class ProjectFixtureAdapter implements ProjectProviderAdapter {
  id = "FIXTURE-PRJ";
  displayName = "Deterministic Project Fixture Adapter";
  domain = "project" as const;

  isConfigured(): boolean {
    return true;
  }

  async testConnection(): Promise<SourceHealthCheckResult> {
    return {
      sourceId: this.id,
      status: "HEALTHY",
      latencyMs: 1,
      message: "Project fixture adapter operational.",
      testedAt: new Date(),
    };
  }

  async search(options: ProviderSearchOptions): Promise<NormalizedProjectResult[]> {
    return [
      {
        sourceId: this.id,
        externalListingId: "fix-prj-001",
        title: "Full Redesign & Ecommerce Migration for Luxury Fashion Brand",
        canonicalUrl: "https://example.com/projects/fashion-redesign",
        originalUrl: "https://example.com/projects/fashion-redesign",
        fullDescription:
          "Looking for an experienced web agency to redesign our existing WordPress catalog into a high-performance Next.js and Shopify headless storefront with multilingual support (English, German, French).",
        category: "Web Design & Ecommerce",
        projectType: "Complete Redesign & Build",
        budgetType: "FIXED",
        budgetMin: 8000,
        budgetMax: 15000,
        currency: "EUR",
        clientDisplayName: "Boutique Prestige GmbH",
        clientLocation: "Germany",
        clientVerified: true,
        postedDate: new Date(Date.now() - 3600000 * 24),
        deadline: new Date(Date.now() + 3600000 * 24 * 30),
        listingStatus: "OPEN",
        requiredSkills: ["Next.js", "React", "TypeScript", "Shopify", "UI/UX Design", "Multilingual"],
        isEmploymentSignal: false,
        provenance: {
          title: "fixture.title",
          canonicalUrl: "fixture.canonicalUrl",
        },
      },
      {
        sourceId: this.id,
        externalListingId: "fix-prj-002",
        title: "Modern Corporate Portal and B2B Client Dashboard",
        canonicalUrl: "https://example.com/projects/corporate-portal",
        originalUrl: "https://example.com/projects/corporate-portal",
        fullDescription:
          "We need a custom web application and client portal for quoting and order tracking. Must feature responsive mobile UI, PDF generation, and PostgreSQL backend integration.",
        category: "Web Application & Dashboard",
        projectType: "Custom SaaS / Web App",
        budgetType: "RANGE",
        budgetMin: 12000,
        budgetMax: 25000,
        currency: "USD",
        clientDisplayName: "Global Logistics Partners LLC",
        clientLocation: "United States",
        clientVerified: true,
        postedDate: new Date(Date.now() - 3600000 * 12),
        deadline: new Date(Date.now() + 3600000 * 24 * 20),
        listingStatus: "OPEN",
        requiredSkills: ["Next.js", "PostgreSQL", "Prisma", "Tailwind CSS", "API Integration"],
        isEmploymentSignal: false,
        provenance: {
          title: "fixture.title",
        },
      },
    ];
  }
}

