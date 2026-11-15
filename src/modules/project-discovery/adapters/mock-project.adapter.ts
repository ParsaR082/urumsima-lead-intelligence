import { BaseProjectAdapter } from "./base.adapter";
import {
  FetchOptions,
  NormalizedProjectListing,
  RawDiscoveredListing,
  SourceCapabilities,
  SourceCategory,
  SourceFetchResult,
  SourceHealthResult,
} from "../domain/types";

export interface MockAdapterOptions {
  sourceKey?: string;
  sourceName?: string;
  category?: SourceCategory;
  failHealthCheck?: boolean;
  failFetch?: boolean;
  failMessage?: string;
  mockListings?: RawDiscoveredListing[];
  generateCount?: number;
}

export class MockProjectSourceAdapter extends BaseProjectAdapter {
  sourceKey: string;
  sourceName: string;
  category: SourceCategory;
  capabilities: SourceCapabilities = {
    hasPagination: true,
    hasTimestamps: true,
    supportsIncremental: true,
    accessMethod: "API",
    countryCoverage: ["GLOBAL", "DE", "IR", "US", "FR"],
    supportedLanguages: ["en", "de", "fa", "fr"],
    rateLimitRpm: 120,
    recommendedPollIntervalSeconds: 60,
    requiresAuth: false,
    termsNotes: "Mock adapter for reliable integration and unit test execution.",
  };

  private options: MockAdapterOptions;

  constructor(options: MockAdapterOptions = {}) {
    super();
    this.options = options;
    this.sourceKey = options.sourceKey || "mock-project-source";
    this.sourceName = options.sourceName || "Mock Project Marketplace";
    this.category = options.category || "FREELANCE";
  }

  setOptions(newOpts: Partial<MockAdapterOptions>) {
    this.options = { ...this.options, ...newOpts };
    if (newOpts.sourceKey) this.sourceKey = newOpts.sourceKey;
    if (newOpts.sourceName) this.sourceName = newOpts.sourceName;
    if (newOpts.category) this.category = newOpts.category;
  }

  async checkHealth(): Promise<SourceHealthResult> {
    if (this.options.failHealthCheck) {
      return {
        status: "ERROR",
        message: this.options.failMessage || "Simulated mock health check failure",
        latencyMs: 10,
      };
    }
    return {
      status: "HEALTHY",
      message: "Mock source ready",
      latencyMs: 5,
    };
  }

  async fetchLatest(options: FetchOptions): Promise<SourceFetchResult> {
    if (this.options.failFetch) {
      throw new Error(this.options.failMessage || "Simulated mock fetch network error");
    }

    if (this.options.mockListings && this.options.mockListings.length > 0) {
      return {
        listings: this.options.mockListings,
        hasMore: false,
        fetchedCount: this.options.mockListings.length,
      };
    }

    const count = this.options.generateCount || options.limit || 5;
    const page = options.cursor ? parseInt(options.cursor, 10) : 1;
    const listings: RawDiscoveredListing[] = [];

    const templates = [
      {
        title: "Website Redesign for Dental Clinic",
        desc: "Looking for an agency or experienced frontend developer to redesign our clinic website with online booking and mobile responsiveness.",
        budget: "€2,500 - €4,000",
        lang: "en",
        country: "DE",
        city: "Munich",
      },
      {
        title: "طراحی و پیاده‌سازی فروشگاه آنلاین قطعات یدکی",
        desc: "نیاز به برنامه‌نویس وب برای توسعه سایت فروشگاهی با درگاه پرداخت شتاب و اتصال به سیستم انبارداری.",
        budget: "۴۵,۰۰۰,۰۰۰ تومان",
        lang: "fa",
        country: "IR",
        city: "Tehran",
      },
      {
        title: "Entwicklung einer E-Commerce Plattform mit Shopify",
        desc: "Wir suchen einen Freelancer für den Aufbau unseres Online-Shops inklusive ERP-Anbindung und Zahlungs-Gateway.",
        budget: "€3,000 - €6,000",
        lang: "de",
        country: "DE",
        city: "Berlin",
      },
      {
        title: "Cross-Platform Mobile App for Food Delivery (Flutter/React Native)",
        desc: "Seeking mobile app developer to build client and courier apps with real-time tracking.",
        budget: "$5,000 - $10,000",
        lang: "en",
        country: "US",
        city: "Austin",
      },
      {
        title: "Développement d'une application SaaS de gestion RH",
        desc: "Projet de création d'un tableau de bord SaaS en Next.js et Node.js avec authentification sécurisée.",
        budget: "€4,500 - €8,000",
        lang: "fr",
        country: "FR",
        city: "Paris",
      },
    ];

    for (let i = 0; i < count; i++) {
      const idx = (page * 10 + i) % templates.length;
      const t = templates[idx];
      const id = `mock-${this.sourceKey}-p${page}-item${i + 1}`;
      const url = `https://mock-marketplace.local/projects/${id}`;

      listings.push({
        sourceKey: this.sourceKey,
        externalId: id,
        originalUrl: url,
        canonicalUrl: url,
        originalTitle: `${t.title} #${i + 1}`,
        originalDescription: t.desc,
        originalLanguage: t.lang,
        countryCode: t.country,
        city: t.city,
        budgetRaw: t.budget,
        clientRaw: {
          clientName: `Client ${i + 1}`,
          verified: true,
        },
        publishedAt: new Date(Date.now() - i * 1800000), // published every 30 mins
        rawMetadata: { isMock: true, pageIndex: i },
      });
    }

    const nextCursor = page < 3 ? String(page + 1) : undefined;

    return {
      listings,
      nextCursor,
      hasMore: !!nextCursor,
      fetchedCount: listings.length,
    };
  }

  async normalizeListing(raw: RawDiscoveredListing): Promise<NormalizedProjectListing> {
    let budgetMin: number | undefined;
    let budgetMax: number | undefined;
    let currency = "EUR";

    if (raw.budgetRaw) {
      if (raw.budgetRaw.includes("$")) currency = "USD";
      if (raw.budgetRaw.includes("تومان")) currency = "IRR";

      const numbers = raw.budgetRaw.match(/\d+[\d,]*/g);
      if (numbers && numbers.length > 0) {
        const parsed = numbers.map((n) => parseFloat(n.replace(/,/g, ""))).filter((n) => !isNaN(n) && n > 0);
        if (parsed.length === 1) {
          budgetMin = parsed[0];
          budgetMax = parsed[0];
        } else if (parsed.length >= 2) {
          budgetMin = Math.min(...parsed);
          budgetMax = Math.max(...parsed);
        }
      }
    }

    return {
      sourceKey: this.sourceKey,
      externalId: raw.externalId,
      originalUrl: raw.originalUrl,
      canonicalUrl: raw.canonicalUrl || raw.originalUrl,
      originalTitle: raw.originalTitle,
      originalDescription: raw.originalDescription,
      originalLanguage: raw.originalLanguage || "en",
      countryCode: raw.countryCode || "GLOBAL",
      countryName: raw.countryCode === "DE" ? "Germany" : raw.countryCode === "IR" ? "Iran" : "Worldwide",
      city: raw.city,
      budgetType: budgetMin || budgetMax ? "RANGE" : "NOT_DISCLOSED",
      budgetAmount: budgetMax || budgetMin,
      budgetMin,
      budgetMax,
      budgetCurrency: currency,
      clientDisplayName: raw.clientRaw?.clientName,
      clientVerified: true,
      publishedAt: raw.publishedAt,
      requiredSkills: ["Web Development", "UI/UX", "API"],
      isEmploymentSignal: false,
      rawMetadata: raw.rawMetadata || {},
    };
  }
}

