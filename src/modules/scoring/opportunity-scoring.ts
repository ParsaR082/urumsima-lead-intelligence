/**
 * UrumSima Opportunity Intelligence V2 — Dual Scoring Engines
 * Implements Section 34 of the specification:
 * 1. Business Opportunity Scoring (Service fit, website improvement, legitimacy, commercial potential, contactability, confidence)
 * 2. Project Opportunity Scoring (Skills fit, budget fit, client credibility, feasibility, commercial attractiveness, freshness)
 */

export interface BusinessScoreInput {
  hasWebsite?: boolean | null;
  websiteStatus?: "WEBSITE_CONFIRMED_EXISTS" | "NO_WEBSITE_FOUND_IN_PROVIDER_DATA" | "UNKNOWN" | string;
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

  // Determine explicit website status
  let isWebsiteConfirmedAbsent = false;
  let isWebsiteConfirmedPresent = false;
  let isWebsiteUnknown = false;

  if (input.websiteStatus === "NO_WEBSITE_FOUND_IN_PROVIDER_DATA") {
    isWebsiteConfirmedAbsent = true;
  } else if (input.websiteStatus === "WEBSITE_CONFIRMED_EXISTS") {
    isWebsiteConfirmedPresent = true;
  } else if (input.websiteStatus === "UNKNOWN") {
    isWebsiteUnknown = true;
  } else if (input.hasWebsite === false) {
    isWebsiteConfirmedAbsent = true;
  } else if (input.hasWebsite === true) {
    isWebsiteConfirmedPresent = true;
  } else {
    // If hasWebsite is null or undefined without explicit confirmation, do not assume absence
    isWebsiteUnknown = true;
  }

  // Direct contact channels usable for digital sales outreach
  const hasPhone = Boolean(input.hasPhone);
  const hasEmail = Boolean(input.hasEmail);
  const hasSocial = Boolean(input.hasSocialChannels);
  const hasDirectContact = hasPhone || hasEmail || hasSocial;
  // NOTE: Physical address (input.hasAddress) is physical legitimacy, NOT a direct digital outreach channel.

  // 1. Service Fit (25% weight)
  let serviceFit = 50;
  if (isWebsiteConfirmedAbsent) {
    if (hasDirectContact) {
      serviceFit = 95;
      reasons.push("فاقد وب‌سایت و دارای کانال ارتباطی مستقیم؛ بالاترین تناسب با خدمات طراحی وب‌سایت جدید (+۲۵)");
    } else {
      serviceFit = 25;
      reasons.push("فاقد وب‌سایت اما به علت نبود راه تماس مستقیم، امکان ارائه خدمات به صورت فعال وجود ندارد");
    }
  } else if (isWebsiteConfirmedPresent) {
    if (input.auditScores?.hasBrokenElements) {
      serviceFit = 90;
      reasons.push("دارای اشکالات فنی در وب‌سایت فعلی؛ تناسب بالا برای بازطراحی و ارتقای ساختاری (+۲۰)");
    } else {
      serviceFit = 60;
    }
  } else {
    // Unknown website status
    serviceFit = 50;
    reasons.push("وضعیت وب‌سایت هنوز نامشخص است؛ نیازمند ممیزی یا استعلام بیشتر برای تعیین تناسب خدمت");
  }

  // 2. Website Improvement Opportunity (25% weight)
  let websiteImprovementOpportunity = 40;
  let websiteQuality = 50;

  if (isWebsiteConfirmedAbsent) {
    websiteQuality = 0;
    if (hasDirectContact) {
      websiteImprovementOpportunity = 100;
      reasons.push("فرصت ۱۰۰٪ ایجاد وب‌سایت اختصاصی برای کسب‌وکار فاقد سایت");
    } else {
      // Without contact, actionable improvement opportunity is heavily reduced
      websiteImprovementOpportunity = 35;
      reasons.push("فرصت تئوریک ایجاد وب‌سایت به علت نبود راه ارتباطی قابل پیگیری نیست");
    }
  } else if (isWebsiteConfirmedPresent) {
    if (input.auditScores) {
      const perf = input.auditScores.performanceScore ?? 70;
      const seo = input.auditScores.seoScore ?? 70;
      const acc = input.auditScores.accessibilityScore ?? 70;
      const avgScore = Math.round((perf + seo + acc) / 3);
      websiteQuality = avgScore;
      websiteImprovementOpportunity = Math.max(10, 100 - avgScore);

      if (avgScore < 60) {
        reasons.push(`کیفیت پایین وب‌سایت فعلی (امتیاز ${avgScore} از ۱۰۰)؛ فرصت آشکار برای بهینه‌سازی سرعت و سئو`);
      }
    } else {
      websiteQuality = 75;
      websiteImprovementOpportunity = 40;
    }
  } else {
    // Unknown website status
    websiteQuality = 50;
    websiteImprovementOpportunity = 40;
  }

  // 3. Business Legitimacy & Physical Activity (15% weight)
  let legitimacy = 25;
  if (input.hasAddress) {
    legitimacy += 35;
    reasons.push("دارای نشانی تجاری و موقعیت فیزیکی ثبت‌شده (+۱۵)");
  }
  if (hasPhone) {
    legitimacy += 25;
    reasons.push("دارای شماره تماس معتبر کسب‌وکار (+۱۰)");
  }
  if (hasSocial) {
    legitimacy += 15;
    reasons.push("دارای کانال‌های اجتماعی فعال (اینستاگرام / واتساپ / فیسبوک)");
  }
  legitimacy = Math.min(100, legitimacy);

  // 4. Commercial Potential (15% weight)
  let commercial = 40;
  if (hasSocial && isWebsiteConfirmedAbsent) {
    commercial = 90;
    reasons.push("کسب‌وکار فعال در شبکه‌های اجتماعی بدون سایت اختصاصی؛ پتانسیل تجاری فوق‌العاده برای فروش وب‌سایت");
  } else if (hasDirectContact) {
    commercial = 60;
  } else {
    commercial = 20; // Uncontactable businesses have negligible near-term commercial value
  }

  // 5. Contactability (10% weight)
  let contactability = 0;
  if (hasPhone) contactability += 45;
  if (hasEmail) contactability += 35;
  if (hasSocial) contactability += 20;
  contactability = Math.min(100, contactability);

  if (!hasDirectContact) {
    reasons.push("فاقد هرگونه کانال ارتباطی مستقیم (تلفن، ایمیل، شبکه‌های اجتماعی)؛ نشانی فیزیکی به عنوان راه تماس مستقیم منظور نمی‌شود");
  }

  // 6. Evidence Confidence & Freshness (10% weight)
  let confidence = 50;
  if (isWebsiteConfirmedPresent || isWebsiteConfirmedAbsent) {
    confidence += 20;
  }
  if (input.hasAddress) {
    confidence += 15;
  }
  if (hasDirectContact) {
    confidence += 15;
  }
  confidence = Math.min(100, confidence);

  // Weighted Total Formula (weights sum to exactly 100%)
  // ServiceFit (25%) + WebsiteImprovement (25%) + Legitimacy (15%) + Commercial (15%) + Contactability (10%) + Confidence (10%)
  let overall = Math.round(
    serviceFit * 0.25 +
      websiteImprovementOpportunity * 0.25 +
      legitimacy * 0.15 +
      commercial * 0.15 +
      contactability * 0.1 +
      confidence * 0.1
  );

  // MANDATORY SPECIFICATION RULE:
  // A business with no website and no usable contact method MUST score strictly below 40.
  // Physical address alone MUST NOT be treated as a verified direct contact method.
  if (isWebsiteConfirmedAbsent && !hasDirectContact) {
    overall = Math.min(overall, 38);
  }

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
