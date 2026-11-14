import { describe, it, expect } from "vitest";
import { CANONICAL_SOURCES } from "../../scripts/seed-source-registry";

describe("Phase 2 - Canonical Source Registry Catalog", () => {
  it("contains all canonical source IDs from specification Section 31", () => {
    const sourceIds = CANONICAL_SOURCES.map((s) => s.id);

    // Business Free
    expect(sourceIds).toContain("BIZ-F01"); // OpenStreetMap
    expect(sourceIds).toContain("BIZ-F02"); // Wikidata
    expect(sourceIds).toContain("BIZ-F03"); // Companies House
    expect(sourceIds).toContain("BIZ-F04"); // SEC EDGAR
    expect(sourceIds).toContain("BIZ-F05"); // Google Search
    expect(sourceIds).toContain("BIZ-F16"); // Google Places
    expect(sourceIds).toContain("BIZ-F17"); // LinkedIn

    // Project Free
    expect(sourceIds).toContain("PRJ-F01"); // Freelancer
    expect(sourceIds).toContain("PRJ-F02"); // TED EU
    expect(sourceIds).toContain("PRJ-F03"); // SAM.gov
    expect(sourceIds).toContain("PRJ-F04"); // Remotive
    expect(sourceIds).toContain("PRJ-F05"); // Arbeitnow
    expect(sourceIds).toContain("PRJ-F06"); // Contracts Finder
    expect(sourceIds).toContain("PRJ-F11"); // Upwork

    // Business Paid & Enrichment
    expect(sourceIds).toContain("BIZ-P01"); // Google Places New
    expect(sourceIds).toContain("BIZ-P04"); // Apollo
    expect(sourceIds).toContain("BIZ-P06"); // Hunter

    // Web Search & Profiling
    expect(sourceIds).toContain("WEB-P01"); // Tavily
    expect(sourceIds).toContain("WEB-P02"); // Exa
    expect(sourceIds).toContain("WEB-I01"); // BuiltWith

    // Audit & AI
    expect(sourceIds).toContain("AUD-F01"); // Playwright
    expect(sourceIds).toContain("AUD-F02"); // Lighthouse
    expect(sourceIds).toContain("AI-F01"); // Gemini
  });

  it("strictly enforces honest access modes and never presents manual directories as automated APIs", () => {
    const manualSources = CANONICAL_SOURCES.filter(
      (s) => s.accessMode === "MANUAL_RESEARCH_ONLY" || s.accessMode === "MANUAL_IMPORT_ONLY"
    );

    const manualIds = manualSources.map((s) => s.id);
    expect(manualIds).toContain("BIZ-F05"); // Google
    expect(manualIds).toContain("BIZ-F06"); // Bing
    expect(manualIds).toContain("BIZ-F07"); // DuckDuckGo
    expect(manualIds).toContain("BIZ-F09"); // Yelp public
    expect(manualIds).toContain("BIZ-F10"); // YellowPages
    expect(manualIds).toContain("BIZ-F17"); // LinkedIn
    expect(manualIds).toContain("PRJ-F11"); // Upwork
  });

  it("never contains actual API key secrets in canonical source definitions", () => {
    for (const src of CANONICAL_SOURCES) {
      const serialized = JSON.stringify(src);
      expect(serialized).not.toContain("AIzaSy"); // Common Google API key prefix
      expect(serialized).not.toContain("sk_"); // Common secret prefix
      expect(serialized).not.toContain("ghp_"); // Common GitHub prefix
    }
  });

  it("verifies Remotive and Arbeitnow are classified under employment signals", () => {
    const remotive = CANONICAL_SOURCES.find((s) => s.id === "PRJ-F04");
    expect(remotive?.domain).toBe("employment");

    const arbeitnow = CANONICAL_SOURCES.find((s) => s.id === "PRJ-F05");
    expect(arbeitnow?.domain).toBe("employment");
  });
});

