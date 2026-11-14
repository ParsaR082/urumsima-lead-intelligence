import { describe, it, expect } from "vitest";
import { sanitizeCsvCell } from "../../src/app/api/opportunities/export/route";

describe("CSV Export & Security Unit Tests (Phase 12 / Section 37)", () => {
  it("escapes cells containing commas, quotes, and newlines safely", () => {
    expect(sanitizeCsvCell("Simple text")).toBe("Simple text");
    expect(sanitizeCsvCell("Berlin, Germany")).toBe('"Berlin, Germany"');
    expect(sanitizeCsvCell('He said "Hello"')).toBe('"He said ""Hello"""');
    expect(sanitizeCsvCell("Line 1\nLine 2")).toBe('"Line 1\nLine 2"');
  });

  it("neutralizes formula injection characters (=, +, -, @, tab, return)", () => {
    // Excel/Calc DDE Formula injection payloads
    expect(sanitizeCsvCell("=1+1")).toBe("'=1+1");
    expect(sanitizeCsvCell("+cmd|' /C calc'!A0")).toBe("'+cmd|' /C calc'!A0");
    expect(sanitizeCsvCell("-100")).toBe("'-100");
    expect(sanitizeCsvCell("@SUM(A1:A10)")).toBe("'@SUM(A1:A10)");
    expect(sanitizeCsvCell("\t=cmd")).toBe("'\t=cmd");
  });

  it("correctly handles Persian, German, Arabic, and Unicode text", () => {
    const persian = "شرکت توسعه فناوری اوروم‌سیما";
    const german = "München Bäckerei & Café GmbH";
    const arabic = "شركة التطوير التقني";

    expect(sanitizeCsvCell(persian)).toBe(persian);
    expect(sanitizeCsvCell(german)).toBe(german);
    expect(sanitizeCsvCell(arabic)).toBe(arabic);
  });

  it("handles null and undefined gracefully without crash", () => {
    expect(sanitizeCsvCell(null)).toBe("");
    expect(sanitizeCsvCell(undefined)).toBe("");
  });
});
