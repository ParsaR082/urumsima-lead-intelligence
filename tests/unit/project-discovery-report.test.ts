import { describe, it, expect } from "vitest";
import { calculateTehranReportWindow, isWithinReportWindow } from "@/modules/project-discovery/reports/report-window";
import {
  opportunityReportCsvGenerator,
  PERSIAN_REPORT_HEADERS,
  OpportunityReportRowData,
} from "@/modules/project-discovery/reports/csv-generator";

describe("Global Opportunity Monitoring Engine - Daily Report & CSV", () => {
  it("calculates exact Asia/Tehran 00:00 to 18:00 reporting window", () => {
    // 2026-11-15 at 12:00:00 UTC = 15:30:00 Asia/Tehran
    const target = new Date("2026-11-15T12:00:00.000Z");
    const window = calculateTehranReportWindow(target, { endHour: 18, endMinute: 0 });

    expect(window.reportDateStr).toBe("2026-11-15");

    // 00:00:00 Asia/Tehran = previous day 20:30:00 UTC
    expect(window.windowStart.toISOString()).toBe("2026-11-14T20:30:00.000Z");
    // 18:00:00 Asia/Tehran = current day 14:30:00 UTC
    expect(window.windowEnd.toISOString()).toBe("2026-11-15T14:30:59.999Z");

    // A time inside the window (e.g. 10:00:00 Asia/Tehran = 06:30:00 UTC)
    const inside = new Date("2026-11-15T06:30:00.000Z");
    expect(isWithinReportWindow(inside, window)).toBe(true);

    // A time after 18:00 Asia/Tehran (e.g. 19:00:00 Asia/Tehran = 15:30:00 UTC)
    const after18 = new Date("2026-11-15T15:30:00.000Z");
    expect(isWithinReportWindow(after18, window)).toBe(false);

    // A time before 00:00 Asia/Tehran (e.g. previous day 23:00 Asia/Tehran = 19:30 UTC)
    const before00 = new Date("2026-11-14T19:30:00.000Z");
    expect(isWithinReportWindow(before00, window)).toBe(false);
  });

  it("calculates full 24-hour end-of-day window (23:59:59)", () => {
    const target = new Date("2026-11-15T12:00:00.000Z");
    const window = calculateTehranReportWindow(target);

    expect(window.reportDateStr).toBe("2026-11-15");
    expect(window.windowStart.toISOString()).toBe("2026-11-14T20:30:00.000Z");
    expect(window.windowEnd.toISOString()).toBe("2026-11-15T20:29:59.999Z"); // 23:59:59.999 Tehran
  });

  it("generates CSV with exact 36 headers including Direct Contact columns and UTF-8 BOM", () => {
    expect(PERSIAN_REPORT_HEADERS.length).toBe(36);
    expect(PERSIAN_REPORT_HEADERS[0]).toBe("شناسه فرصت");
    expect(PERSIAN_REPORT_HEADERS[1]).toBe("عنوان فارسی");
    expect(PERSIAN_REPORT_HEADERS[35]).toBe("منابع مرتبط");

    expect(PERSIAN_REPORT_HEADERS).toContain("Direct Contact (ارتباط مستقیم)");
    expect(PERSIAN_REPORT_HEADERS).toContain("Contact Method (روش ارتباط)");
    expect(PERSIAN_REPORT_HEADERS).toContain("Contact Value (اطلاعات تماس)");
    expect(PERSIAN_REPORT_HEADERS).toContain("Contact Source URL (URL منبع تماس)");
    expect(PERSIAN_REPORT_HEADERS).toContain("Contact Verification Status (وضعیت اعتبارسنجی)");

    const sampleRows: OpportunityReportRowData[] = [
      {
        id: "opp-101",
        titleFa: "طراحی فروشگاه اینترنتی مد و پوشاک",
        originalTitle: "Fashion E-Commerce Redesign",
        originalDescription: "Full stack rebuild with Shopify and Next.js.",
        summaryFa: "پروژه بازطراحی فروشگاه آنلاین",
        country: "آلمان",
        city: "مونیخ",
        originalLanguage: "en",
        opportunityType: "پروژه فریلنسری",
        hasDirectContact: true,
        contactMethod: "EMAIL",
        contactValue: "client@brand.de",
        contactSourceUrl: "https://example.com/jobs/101",
        contactVerificationStatus: "EXTRACTED_PUBLIC",
        serviceCategories: ["طراحی فروشگاه", "توسعه فرانت‌اند"],
        technologies: ["Next.js", "Shopify"],
        clientCompanyName: "Mode GmbH",
        primarySource: "Upwork",
        sourceCategory: "فریلنسری",
        originalUrl: "https://example.com/jobs/101",
        proposalUrl: "https://example.com/jobs/101/apply",
        publishedAt: new Date("2026-11-15T10:00:00.000Z"),
        firstDiscoveredAt: new Date("2026-11-15T10:05:00.000Z"),
        lastSeenAt: new Date("2026-11-15T10:05:00.000Z"),
        budgetRaw: "€3,000",
        budgetCurrency: "EUR",
        scoreOverall: 88,
        scoreConfidence: 0.95,
        scoreExplanation: "تطابق کامل پشته مهارت و بودجه تأیید شده",
        reviewStatus: "اولویت بالا",
        relatedSources: ["Remotive", "Upwork"],
      },
    ];

    const csv = opportunityReportCsvGenerator.generateCsv(sampleRows);

    // 1. Must start with UTF-8 BOM
    expect(csv.startsWith("\uFEFF")).toBe(true);

    // 2. Contains Persian headers
    expect(csv).toContain("شناسه فرصت");
    expect(csv).toContain("عنوان فارسی");

    // 3. Contains row values
    expect(csv).toContain("طراحی فروشگاه اینترنتی مد و پوشاک");
    expect(csv).toContain("Fashion E-Commerce Redesign");
    expect(csv).toContain("88/100");
    expect(csv).toContain("95%");
  });

  it("sanitizes spreadsheet formula injection in cells", () => {
    const maliciousValue = "=cmd|' /C calc'!A0";
    const escaped = opportunityReportCsvGenerator.escapeCell(maliciousValue);

    // Must be prepended with a single quote so Excel treats it as literal text, not formula
    expect(escaped).toBe("\"'=cmd|' /C calc'!A0\"");

    const plusFormula = "+SUM(A1:A10)";
    expect(opportunityReportCsvGenerator.escapeCell(plusFormula)).toBe("\"'+SUM(A1:A10)\"");

    const atFormula = "@SUM(B1:B5)";
    expect(opportunityReportCsvGenerator.escapeCell(atFormula)).toBe("\"'@SUM(B1:B5)\"");
  });

  it("handles null, undefined, and empty cells with standard Persian fallback", () => {
    expect(opportunityReportCsvGenerator.escapeCell(null)).toBe('"نامشخص"');
    expect(opportunityReportCsvGenerator.escapeCell(undefined)).toBe('"نامشخص"');
    expect(opportunityReportCsvGenerator.escapeCell("")).toBe('"نامشخص"');
  });
});

