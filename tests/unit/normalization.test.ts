import { describe, it, expect } from "vitest";
import {
  normalizeDomain,
  normalizeUrl,
  normalizePhone,
  normalizeBusinessName,
  normalizeCountryCode,
} from "@/modules/discovery/normalization";

describe("Normalization Module", () => {
  describe("normalizeDomain", () => {
    it("strips https, www, path, and queries", () => {
      expect(normalizeDomain("https://www.example.com/shoes/b2b?utm=123")).toBe("example.com");
      expect(normalizeDomain("http://SUBDOMAIN.shop-online.de/")).toBe("subdomain.shop-online.de");
      expect(normalizeDomain("www.munich-leather.de:8080/contact")).toBe("munich-leather.de");
    });

    it("returns null for invalid inputs", () => {
      expect(normalizeDomain("")).toBeNull();
      expect(normalizeDomain("not-a-domain")).toBeNull();
      expect(normalizeDomain(null)).toBeNull();
    });
  });

  describe("normalizeUrl", () => {
    it("standardizes URL protocol and removes tracking parameters", () => {
      const url = "example.com/products?utm_source=google&utm_campaign=winter&id=42";
      const normalized = normalizeUrl(url);
      expect(normalized).toBe("https://example.com/products?id=42");
    });
  });

  describe("normalizePhone", () => {
    it("handles German domestic format with default dial code", () => {
      expect(normalizePhone("030 12345678", "DE")).toBe("+493012345678");
      expect(normalizePhone("+49 (0) 89 9876-5432", "DE")).toBe("+498998765432");
    });

    it("handles UAE phone numbers", () => {
      expect(normalizePhone("+971 4 223 3445", "AE")).toBe("+97142233445");
      expect(normalizePhone("04 8812345", "AE")).toBe("+97148812345");
    });
  });

  describe("normalizeBusinessName", () => {
    it("removes unicode zero-width spaces and collapses whitespaces", () => {
      const raw = "  Schuhhaus \u200B  Schneider   GmbH  ";
      expect(normalizeBusinessName(raw)).toBe("schuhhaus schneider gmbh");
    });
  });

  describe("normalizeCountryCode", () => {
    it("maps names to ISO 2-letter codes", () => {
      expect(normalizeCountryCode("Germany")).toBe("DE");
      expect(normalizeCountryCode("DEUTSCHLAND")).toBe("DE");
      expect(normalizeCountryCode("United Arab Emirates")).toBe("AE");
      expect(normalizeCountryCode("France")).toBe("FR");
    });
  });
});

