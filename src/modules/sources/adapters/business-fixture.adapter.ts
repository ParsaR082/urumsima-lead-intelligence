import { BusinessProviderAdapter } from "./base";
import { ProviderSearchOptions, NormalizedBusinessResult, SourceHealthCheckResult } from "../types";

export class BusinessFixtureAdapter implements BusinessProviderAdapter {
  id = "FIXTURE-BIZ";
  displayName = "Deterministic Business Fixture Adapter";
  domain = "business" as const;

  isConfigured(): boolean {
    return true;
  }

  async testConnection(): Promise<SourceHealthCheckResult> {
    return {
      sourceId: this.id,
      status: "HEALTHY",
      latencyMs: 1,
      message: "Fixture adapter operational.",
      testedAt: new Date(),
    };
  }

  async search(options: ProviderSearchOptions): Promise<NormalizedBusinessResult[]> {
    const country = options.countryCode && options.countryCode !== "GLOBAL" ? options.countryCode : "DE";
    const city = options.city && options.city !== "All" ? options.city : "Berlin";

    return [
      {
        sourceId: this.id,
        externalId: "fix-biz-001",
        name: `Müller Feinmechanik & Präzision ${city}`,
        category: "Industrial Manufacturing",
        countryCode: country,
        countryName: options.countryName || "Germany",
        city,
        address: `Industriestraße 45, ${city}`,
        websiteUrl: "https://mueller-praezision-example.de",
        phone: "+49 30 892341",
        email: "info@mueller-praezision-example.de",
        provenance: {
          name: "fixture.name",
          websiteUrl: "fixture.website",
        },
      },
      {
        sourceId: this.id,
        externalId: "fix-biz-002",
        name: `Boutique Elegance ${city}`,
        category: "Clothing & Footwear",
        countryCode: country,
        countryName: options.countryName || "Germany",
        city,
        address: `Kurfürstendamm 112, ${city}`,
        websiteUrl: null, // Test lead with no website!
        phone: "+49 30 782194",
        instagramUrl: "https://instagram.com/boutique_elegance_de",
        whatsappPhone: "+4917612345678",
        provenance: {
          name: "fixture.name",
        },
      },
      {
        sourceId: this.id,
        externalId: "fix-biz-003",
        name: `Al-Noor Trade & Logistics ${city}`,
        category: "Import & Export",
        countryCode: options.countryCode || "AE",
        countryName: "United Arab Emirates",
        city: "Dubai",
        address: "Al Quoz Industrial 3, Dubai",
        websiteUrl: "https://alnoor-trade-uae-example.com",
        phone: "+971 4 398 2211",
        email: "contact@alnoor-trade-uae-example.com",
        whatsappPhone: "+971501234567",
        provenance: {
          name: "fixture.name",
          websiteUrl: "fixture.website",
        },
      },
    ];
  }
}

