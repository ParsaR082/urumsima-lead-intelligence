import {
  BusinessDiscoveryProvider,
  BusinessSearchInput,
  ProviderBusinessResult,
  ProviderConnectionResult,
} from "../types";

export class FixtureDiscoveryProvider implements BusinessDiscoveryProvider {
  id = "fixture";
  displayName = "Deterministic Fixture Provider (Local Testing)";

  isConfigured(): boolean {
    return true;
  }

  async testConnection(): Promise<ProviderConnectionResult> {
    return {
      success: true,
      message: "Fixture provider is online and operational for local deterministic testing.",
      latencyMs: 1,
    };
  }

  async search(input: BusinessSearchInput): Promise<ProviderBusinessResult[]> {
    const timestamp = new Date();

    // Sample deterministic leads customized by country & city
    const samplePool: Record<string, Array<Omit<ProviderBusinessResult, "retrievedAt">>> = {
      DE: [
        {
          providerId: this.id,
          externalId: "fixture_de_001",
          name: "Schuhhaus Schneider Berlin",
          category: "Shoe & Leather Goods Retail",
          countryCode: "DE",
          countryName: "Germany",
          city: "Berlin",
          address: "Friedrichstraße 120, 10117 Berlin",
          websiteUrl: "https://schneider-shoes-berlin-demo.de",
          phone: "+49 30 12345678",
          email: "kontakt@schneider-shoes-berlin-demo.de",
          latitude: 52.520008,
          longitude: 13.404954,
          sourceUrl: "https://osm.org/node/fixture_de_001",
          rating: 4.2,
          reviewCount: 38,
          fieldProvenance: {
            name: { source: "fixture", confidence: 1.0 },
            websiteUrl: { source: "fixture", confidence: 1.0 },
            phone: { source: "fixture", confidence: 0.9 },
          },
          rawMetadata: { fixtureType: "retail_shoes", testRecord: true },
        },
        {
          providerId: this.id,
          externalId: "fixture_de_002",
          name: "Bavaria Holzwerk & Möbel Manufaktur",
          category: "Furniture Manufacturer & Custom Carpentry",
          countryCode: "DE",
          countryName: "Germany",
          city: "München",
          address: "Leopoldstraße 88, 80802 München",
          websiteUrl: "http://bavaria-holz-manufaktur-example.de",
          phone: "+49 89 98765432",
          email: "info@bavaria-holz-manufaktur-example.de",
          latitude: 48.135125,
          longitude: 11.581981,
          sourceUrl: "https://osm.org/node/fixture_de_002",
          rating: 4.7,
          reviewCount: 52,
          fieldProvenance: {
            name: { source: "fixture", confidence: 1.0 },
            websiteUrl: { source: "fixture", confidence: 0.95 },
          },
          rawMetadata: { fixtureType: "manufacturing_b2b", testRecord: true },
        },
        {
          providerId: this.id,
          externalId: "fixture_de_003",
          name: "Werkstatt Müller Maschinenbau",
          category: "Industrial Equipment & Tool Workshop",
          countryCode: "DE",
          countryName: "Germany",
          city: "Stuttgart",
          address: "Industriestraße 14, 70565 Stuttgart",
          websiteUrl: null, // Lead without website for testing website opportunity!
          phone: "+49 711 5544332",
          email: null,
          latitude: 48.775846,
          longitude: 9.182932,
          sourceUrl: "https://osm.org/node/fixture_de_003",
          rating: 3.9,
          reviewCount: 14,
          fieldProvenance: {
            name: { source: "fixture", confidence: 1.0 },
            phone: { source: "fixture", confidence: 0.8 },
          },
          rawMetadata: { fixtureType: "workshop_no_website", testRecord: true },
        },
      ],
      AE: [
        {
          providerId: this.id,
          externalId: "fixture_ae_001",
          name: "Al Noor Perfumes & Oud Trading",
          category: "Beauty & Wellness Retailer",
          countryCode: "AE",
          countryName: "United Arab Emirates",
          city: "Dubai",
          address: "Deira Gold Souk, Building 14, Dubai",
          websiteUrl: "https://alnoor-perfumes-dxb-demo.ae",
          phone: "+971 4 2233445",
          email: "sales@alnoor-perfumes-dxb-demo.ae",
          latitude: 25.2697,
          longitude: 55.3095,
          sourceUrl: "https://osm.org/node/fixture_ae_001",
          rating: 4.5,
          reviewCount: 64,
          fieldProvenance: {
            name: { source: "fixture", confidence: 1.0 },
            websiteUrl: { source: "fixture", confidence: 0.95 },
          },
          rawMetadata: { fixtureType: "retail_perfumes", testRecord: true },
        },
        {
          providerId: this.id,
          externalId: "fixture_ae_002",
          name: "Gulf Logistics & Heavy Commercial Parts FZE",
          category: "Automotive & Commercial Vehicles Distribution",
          countryCode: "AE",
          countryName: "United Arab Emirates",
          city: "Dubai",
          address: "Jebel Ali Free Zone (JAFZA) South, Dubai",
          websiteUrl: "http://gulf-parts-logistics-example.com",
          phone: "+971 4 8812345",
          email: "inquiry@gulf-parts-logistics-example.com",
          latitude: 24.9857,
          longitude: 55.0844,
          sourceUrl: "https://osm.org/node/fixture_ae_002",
          rating: 4.1,
          reviewCount: 29,
          fieldProvenance: {
            name: { source: "fixture", confidence: 1.0 },
            websiteUrl: { source: "fixture", confidence: 0.9 },
          },
          rawMetadata: { fixtureType: "b2b_wholesale", testRecord: true },
        },
      ],
    };

    const targetList = samplePool[input.countryCode.toUpperCase()] || samplePool.DE;

    return targetList.slice(0, input.maxResults).map((item) => ({
      ...item,
      retrievedAt: timestamp,
    }));
  }
}

