import { describe, it, expect } from "vitest";
import { LeadAnalysisSchema } from "@/modules/ai-scoring/gemini-service";

describe("Gemini Structured Output Validation", () => {
  it("validates valid lead analysis output", () => {
    const validPayload = {
      businessSummary: "تولیدکننده معتبر مبلمان با ۳۰ سال سابقه در مونیخ",
      businessType: "Manufacturer & B2B Wholesaler",
      targetMarketFit: 85,
      websiteQuality: 40,
      serviceFit: 90,
      opportunityScore: 82,
      recommendedServices: ["Website Redesign", "B2B Product Catalogue", "Technical SEO"],
      detectedProblems: [
        {
          title: "عدم وجود کاتالوگ آنلاین",
          explanation: "مشتریان نمی‌توانند مشخصات فنی مبلمان را مشاهده کنند.",
          severity: "high",
          evidence: "No catalogue section found on site",
        },
      ],
      opportunityReasons: ["گردش مالی بالا و نبود سایت مدرن"],
      risks: ["ممکن است به روش سنتی فروش پایبند باشند."],
      missingInformation: ["ایمیل مستقیم مدیر عامل"],
      recommendedNextAction: "تماس تلفنی اولیه جهت معرفی نمونه کارهای صنعتی اوروم‌سیما",
      outreachDraft: {
        language: "fa",
        subject: "ایده‌هایی برای توسعه کاتالوگ دیجیتال",
        body: "با سلام و احترام...",
      },
    };

    const parsed = LeadAnalysisSchema.safeParse(validPayload);
    expect(parsed.success).toBe(true);
  });

  it("rejects payload with invalid scores or invalid severity", () => {
    const invalidPayload = {
      businessSummary: "Test",
      businessType: "Retail",
      targetMarketFit: 150, // Out of range (>100)
      websiteQuality: -10,  // Out of range (<0)
      serviceFit: 80,
      opportunityScore: 70,
      recommendedServices: [],
      detectedProblems: [
        {
          title: "Test",
          explanation: "Test",
          severity: "urgent", // Not a valid enum value
        },
      ],
      opportunityReasons: [],
      risks: [],
      missingInformation: [],
      recommendedNextAction: "Call them",
    };

    const parsed = LeadAnalysisSchema.safeParse(invalidPayload);
    expect(parsed.success).toBe(false);
  });
});

