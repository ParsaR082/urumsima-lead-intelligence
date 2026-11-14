/**
 * UrumSima Opportunity Intelligence V2 — Dual Scoring Engines
 * Implements Section 34 of the specification:
 * 1. Business Opportunity Scoring (Service fit, website improvement, legitimacy, commercial potential, contactability, confidence)
 * 2. Project Opportunity Scoring (Skills fit, budget fit, client credibility, feasibility, commercial attractiveness, freshness)
 */

export interface BusinessScoreInput {
  hasWebsite: boolean;
  hasPhone: boolean;
  hasEmail: boolean;
  hasAddress: boolean;
  hasSocialChannels?: boolean;
  industryKey?: string;
  auditScores?: {
    performanceScore?: number | null;
    seoScore?: number | null;
    accessibilityScore?: number | null;
    bestPracticesScore?: number | null;
    hasBrokenElements?: boolean;
    hasEcommerceSignals?: boolean;
  };
}

export interface BusinessScoreResult {
  opportunityScore: number;
  websiteQualityScore: number;
  businessPotentialScore: number;
  serviceFitScore: number;
  contactabilityScore: number;
  confidenceScore: number;
  explanation: string;
}

export function calculateBusinessOpportunityScore(input: BusinessScoreInput): BusinessScoreResult {
  const reasons: string[] = [];

  // 1. Service Fit (25% weight)
  let serviceFit = 70;
  if (!input.hasWebsite) {
    serviceFit = 95;
    reasons.push("فاقد وب‌سایت است؛ بالاترین تناسب با خدمات طراحی و پیاده‌سازی وب‌سایت جدید اوروم‌سیما (+۲۵)");
  } else if (input.auditScores?.hasBrokenElements) {
    serviceFit = 90;
    reasons.push("دارای اشکالات فنی در وب‌سایت فعلی؛ تناسب بالا برای بازطراحی و ارتقای ساختاری (+۲۰)");
  } else {
    serviceFit = 65;
  }

  // 2. Website Improvement Opportunity (25% weight)
  let websiteImprovementOpportunity = 50;
  let websiteQuality = 80;

  if (!input.hasWebsite) {
    websiteImprovementOpportunity = 100;
    websiteQuality = 0;
  } else if (input.auditScores) {
    const perf = input.auditScores.performanceScore ?? 70;
    const seo = input.auditScores.seoScore ?? 70;
    const acc = input.auditScores.accessibilityScore ?? 70;
    const avgScore = Math.round((perf + seo + acc) / 3);
    websiteQuality = avgScore;
    websiteImprovementOpportunity = Math.max(10, 100 - avgScore);

    if (avgScore < 60) {
      reasons.push(`کیفیت پایین وب‌سایت فعلی (امتیاز ${avgScore} از ۱۰۰)؛ فرصت آشکار برای بهینه‌سازی سرعت و سئو`);
    }
  }

  // Contactability & Legitimacy Guard:
  // Missing a website alone must NEVER automatically produce an excellent score if the business is uncontactable.
  const hasAnyContact = !!(input.hasPhone || input.hasEmail || input.hasSocialChannels);
  if (!hasAnyContact) {
    serviceFit = Math.min(serviceFit, 40);
    websiteImprovementOpportunity = Math.min(websiteImprovementOpportunity, 45);
    reasons.push("فاقد هرگونه کانال ارتباطی مستقیم (تلفن، ایمیل، یا شبکه‌های اجتماعی)؛ اولویت تماس پایین");
  }

  // 3. Business Legitimacy & Activity (15% weight)
  let legitimacy = 40;
  if (input.hasAddress) {
    legitimacy += 30;
    reasons.push("دارای نشانی تجاری و موقعیت فیزیکی ثبت‌شده (+۱۵)");
  }
  if (input.hasPhone) {
    legitimacy += 20;
    reasons.push("دارای شماره تماس معتبر کسب‌وکار (+۱۰)");
  }
  if (input.hasSocialChannels) {
    legitimacy += 10;
    reasons.push("دارای کانال‌های اجتماعی فعال (اینستاگرام / واتساپ / فیسبوک)");
  }
  legitimacy = Math.min(100, legitimacy);

  // 4. Commercial Potential (15% weight)
  let commercial = 60;
  if (input.hasSocialChannels && !input.hasWebsite) {
    commercial = 90;
    reasons.push("کسب‌وکار فعال در شبکه‌های اجتماعی بدون سایت اختصاصی؛ پتانسیل تجاری فوق‌العاده برای فروش وب‌سایت");
  }

  // 5. Contactability (10% weight)
  let contactability = 20;
  if (input.hasPhone) contactability += 40;
  if (input.hasEmail) contactability += 30;
  if (input.hasSocialChannels) contactability += 10;
  contactability = Math.min(100, contactability);

  // 6. Evidence Confidence & Freshness (10% weight)
  const confidence = 85;

  // Weighted Total Formula
  const overall = Math.round(
    serviceFit * 0.25 +
      websiteImprovementOpportunity * 0.25 +
      legitimacy * 0.15 +
      commercial * 0.15 +
      contactability * 0.1 +
      confidence * 0.1
  );

  return {
    opportunityScore: Math.min(100, Math.max(10, overall)),
    websiteQualityScore: websiteQuality,
    businessPotentialScore: legitimacy,
    serviceFitScore: serviceFit,
    contactabilityScore: contactability,
    confidenceScore: confidence / 100,
    explanation: reasons.join(" • "),
  };
}

export interface ProjectScoreInput {
  title: string;
  description: string;
  budgetMin?: number | null;
  budgetMax?: number | null;
  currency?: string | null;
  budgetType?: string;
  clientVerified?: boolean;
  clientLocation?: string | null;
  listingStatus?: string | null;
  requiredSkills?: string[];
  postedDate?: Date | null;
  deadline?: Date | null;
}

export interface ProjectScoreResult {
  overallScore: number;
  projectFitScore: number;
  skillsFitScore: number;
  budgetFitScore: number;
  clientCredibilityScore: number;
  feasibilityScore: number;
  commercialAttractivenessScore: number;
  freshnessScore: number;
  confidenceScore: number;
  explanation: string;
}

export function calculateProjectFitScore(input: ProjectScoreInput): ProjectScoreResult {
  const reasons: string[] = [];
  const text = `${input.title} ${input.description}`.toLowerCase();

  // 1. Skills / Portfolio Fit (30% weight)
  let skillsFit = 50;
  const coreKeywords = ["website", "web design", "next.js", "react", "frontend", "ecommerce", "ui/ux", "tailwind", "api", "dashboard"];
  const matches = coreKeywords.filter((k) => text.includes(k));

  if (matches.length >= 3) {
    skillsFit = 95;
    reasons.push(`تطابق فنی عالی با تخصص‌های اوروم‌سیما (${matches.slice(0, 3).join(", ")}) (+۳۰)`);
  } else if (matches.length >= 1) {
    skillsFit = 80;
    reasons.push(`تطابق با حوزه‌های توسعه وب اوروم‌سیما (${matches.join(", ")}) (+۲۲)`);
  } else {
    skillsFit = 20;
    reasons.push("عدم تطابق مشخص با پشته فناوری و خدمات وب اوروم‌سیما (-۱۵)");
  }

  // 2. Budget / Scope Fit (20% weight)
  let budgetFit = 50;
  const maxBudget = input.budgetMax || input.budgetMin || 0;
  if (maxBudget >= 5000) {
    budgetFit = 95;
    reasons.push(`بودجه مطلوب پروژه (${maxBudget.toLocaleString()} ${input.currency || "EUR"}) (+۲۰)`);
  } else if (maxBudget >= 1500) {
    budgetFit = 80;
    reasons.push(`بودجه استاندارد برای اجرای فاز اول پروژه (+۱۵)`);
  } else if (input.budgetType === "NOT_DISCLOSED") {
    budgetFit = 65;
  } else {
    budgetFit = 50;
  }

  // 3. Client Credibility (15% weight)
  let credibility = 60;
  if (input.clientVerified) {
    credibility = 90;
    reasons.push("هویت یا سابقه کارفرما تأییدشده است (+۱۵)");
  }

  // 4. Delivery Feasibility (15% weight)
  let feasibility = 85;
  if (input.listingStatus === "CLOSED" || input.listingStatus === "EXPIRED") {
    feasibility = 10;
  }

  // 5. Commercial Attractiveness (10% weight)
  let attractiveness = 75;
  if (text.includes("redesign") || text.includes("ecommerce") || text.includes("saas") || text.includes("b2b")) {
    attractiveness = 90;
    reasons.push("پروژه دارای ارزش افزوده و پتانسیل همکاری بلندمدت است (+۱۰)");
  }

  // 6. Freshness (10% weight)
  let freshness = 90;
  if (input.listingStatus === "CLOSED" || input.listingStatus === "EXPIRED") {
    freshness = 0;
    reasons.push("آگهی منقضی یا بسته شده است (-۱۰)");
  } else if (input.postedDate) {
    const ageDays = (Date.now() - input.postedDate.getTime()) / (1000 * 3600 * 24);
    if (ageDays <= 2) {
      freshness = 100;
      reasons.push("آگهی کاملاً تازه منتشر شده است (زیر ۴۸ ساعت) (+۱۰)");
    } else if (ageDays > 30) {
      freshness = 20;
    } else if (ageDays > 14) {
      freshness = 50;
    }
  }

  const overall = Math.round(
    skillsFit * 0.3 +
      budgetFit * 0.2 +
      credibility * 0.15 +
      feasibility * 0.15 +
      attractiveness * 0.1 +
      freshness * 0.1
  );

  const finalScore = Math.min(100, Math.max(10, overall));

  return {
    overallScore: finalScore,
    projectFitScore: finalScore,
    skillsFitScore: skillsFit,
    budgetFitScore: budgetFit,
    clientCredibilityScore: credibility,
    feasibilityScore: feasibility,
    commercialAttractivenessScore: attractiveness,
    freshnessScore: freshness,
    confidenceScore: 0.85,
    explanation: reasons.join(" • "),
  };
}
