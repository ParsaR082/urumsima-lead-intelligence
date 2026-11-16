import { describe, it, expect } from "vitest";
import { contactExtractor } from "@/modules/project-discovery/contact-extraction/contact-extractor";
import { RawDiscoveredListing, NormalizedProjectListing } from "@/modules/project-discovery/domain/types";

describe("Direct Contact Extraction Engine (Deterministic & Zero-Hallucination)", () => {
  const baseRaw: RawDiscoveredListing = {
    sourceKey: "hackernews-freelance",
    externalId: "test-1",
    originalTitle: "Looking for Senior Next.js / TypeScript Developer",
    originalDescription: "We need an experienced developer. Email us at dev@startup.co or ping on WhatsApp +1 (555) 234-5678. Also check https://startup.co/contact",
    originalUrl: "https://news.ycombinator.com/item?id=test-1",
    publishedAt: new Date(),
  };

  const baseNormalized: NormalizedProjectListing = {
    sourceKey: "hackernews-freelance",
    externalId: "test-1",
    originalUrl: "https://news.ycombinator.com/item?id=test-1",
    originalTitle: "Looking for Senior Next.js / TypeScript Developer",
    originalDescription: baseRaw.originalDescription,
    originalLanguage: "en",
    countryCode: "GLOBAL",
    budgetType: "NOT_DISCLOSED",
    requiredSkills: [],
    isEmploymentSignal: false,
    rawMetadata: {},
  };

  it("extracts direct email and excludes internal platform domains", () => {
    const raw: RawDiscoveredListing = {
      ...baseRaw,
      originalDescription: "Contact me at projects@acmeagency.com. Do not message on support@freelancer.com or noreply@upwork.com",
    };
    const norm = { ...baseNormalized, originalDescription: raw.originalDescription };

    const res = contactExtractor.extract(raw, norm);
    expect(res.hasDirectContact).toBe(true);
    expect(res.contacts.some((c) => c.type === "EMAIL" && c.value === "projects@acmeagency.com")).toBe(true);
    expect(res.contacts.some((c) => c.value.includes("freelancer.com"))).toBe(false);
    expect(res.contacts.some((c) => c.value.includes("upwork.com"))).toBe(false);
    expect(res.directContactScore).toBe(100);
  });

  it("extracts WhatsApp links and phone numbers correctly", () => {
    const raw: RawDiscoveredListing = {
      ...baseRaw,
      originalDescription: "Quick response on WhatsApp: https://wa.me/4917612345678 or call Tel: +49 176 12345678",
    };
    const norm = { ...baseNormalized, originalDescription: raw.originalDescription };

    const res = contactExtractor.extract(raw, norm);
    expect(res.hasDirectContact).toBe(true);
    expect(res.contacts.some((c) => c.type === "WHATSAPP" && c.value.includes("4917612345678"))).toBe(true);
    expect(res.primaryContact?.type).toBe("WHATSAPP");
  });

  it("extracts direct website contact form and social profiles", () => {
    const raw: RawDiscoveredListing = {
      ...baseRaw,
      originalDescription: "Our company site: https://cloudservices.de/contact and LinkedIn: https://linkedin.com/company/cloudservices-de Telegram: https://t.me/cloudceo",
    };
    const norm = { ...baseNormalized, originalDescription: raw.originalDescription };

    const res = contactExtractor.extract(raw, norm);
    expect(res.hasDirectContact).toBe(true);
    expect(res.contacts.some((c) => c.type === "WEBSITE_FORM" && c.value === "https://cloudservices.de/contact")).toBe(true);
    expect(res.contacts.some((c) => c.type === "SOCIAL_PROFILE" && c.value.includes("linkedin.com"))).toBe(true);
    expect(res.contacts.some((c) => c.type === "TELEGRAM" && c.value.includes("cloudceo"))).toBe(true);
  });

  it("returns hasDirectContact false and 10 score for platform walled garden with no contact info", () => {
    const raw: RawDiscoveredListing = {
      sourceKey: "freelancer-projects",
      externalId: "fl-12345",
      originalTitle: "WordPress Site Redesign",
      originalDescription: "Need a freelancer to fix css bugs and rebuild homepage. Submit your bid here.",
      originalUrl: "https://freelancer.com/projects/12345",
    };
    const norm = { ...baseNormalized, sourceKey: raw.sourceKey, originalDescription: raw.originalDescription };

    const res = contactExtractor.extract(raw, norm);
    expect(res.hasDirectContact).toBe(false);
    expect(res.contacts.length).toBe(0);
    expect(res.primaryContact).toBeUndefined();
    expect(res.directContactScore).toBe(10); // Heavily penalized
  });
});

