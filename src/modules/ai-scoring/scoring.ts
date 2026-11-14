export interface ScoringInput {
  hasWebsite: boolean;
  hasPhone: boolean;
  hasEmail: boolean;
  hasAddress: boolean;
  rating?: number | null;
  reviewCount?: number | null;
  category?: string | null;
  auditScores?: {
    performanceScore?: number | null;
    seoScore?: number | null;
    accessibilityScore?: number | null;
    bestPracticesScore?: number | null;
    hasBrokenElements?: boolean;
    hasEcommerceSignals?: boolean;
  } | null;
  aiAssessment?: {
    websiteQuality?: number | null;
    businessPotential?: number | null;
    serviceFit?: number | null;
    opportunityScore?: number | null;
    reasons?: string[];
  } | null;
}

export interface ScoringOutput {
  businessPotentialScore: number; // 0-100: Commercial viability & legitimacy
  websiteQualityScore: number;    // 0-100: Current quality (lower = higher redesign need)
  serviceFitScore: number;        // 0-100: Match with UrumSima web services
  opportunityScore: number;       // 0-100: Final prioritization score
  explanation: string;            // Transparent reasoning
}

export function calculateOpportunityScore(input: ScoringInput): ScoringOutput {
  const reasons: string[] = [];

  // 1. Calculate Business Potential (0-100)
  // Evaluates legitimacy, customer activity, and contactability
  let businessPotential = 40; // baseline

  if (input.hasAddress) {
    businessPotential += 15;
    reasons.push("دارای آدرس تجاری ثبت‌شده (+۱۵)");
  }
  if (input.hasPhone) {
    businessPotential += 15;
    reasons.push("دارای شماره تماس معتبر (+۱۵)");
  }
  if (input.hasEmail) {
    businessPotential += 10;
    reasons.push("دارای ایمیل رسمی کاری (+۱۰)");
  }

  if (input.reviewCount && input.reviewCount > 0) {
    const reviewBonus = Math.min(Math.floor(input.reviewCount / 2), 15);
    businessPotential += reviewBonus;
    reasons.push(`فعالیت کاربران با ${input.reviewCount} نظر ثبت‌شده (+${reviewBonus})`);
  }

  if (input.rating && input.rating >= 4.0) {
    businessPotential += 5;
  }

  businessPotential = Math.min(Math.max(businessPotential, 10), 100);

  // 2. Calculate Website Quality (0-100)
  let websiteQuality: number;

  if (!input.hasWebsite) {
    websiteQuality = 0; // No website
    reasons.push("فاقد وب‌سایت است؛ فرصت مستقیم برای طراحی وب‌سایت جدید");
  } else if (input.auditScores) {
    // If we have real audit results
    const perf = input.auditScores.performanceScore ?? 50;
    const seo = input.auditScores.seoScore ?? 50;
    const a11y = input.auditScores.accessibilityScore ?? 50;
    const bp = input.auditScores.bestPracticesScore ?? 50;
    websiteQuality = Math.round((perf + seo + a11y + bp) / 4);
    if (input.auditScores.hasBrokenElements) {
      websiteQuality = Math.max(websiteQuality - 20, 10);
      reasons.push("ایرادات فنی یا عدم واکنش‌گرایی در ممیزی کشف شد");
    }
  } else {
    // Has website, not yet audited: baseline 60
    websiteQuality = 60;
  }

  // 3. Calculate Service Fit (0-100)
  // Match with UrumSima's agency strengths: custom web, ecommerce, catalogues, redesigns
  let serviceFit = 60;
  if (!input.hasWebsite) {
    serviceFit = 85; // New website builds are core capability
    reasons.push("تناسب بالا با خدمات طراحی و راه‌اندازی سایت اولیه اوروم‌سیما");
  } else if (websiteQuality < 50) {
    serviceFit = 90; // Major redesign / modernization
    reasons.push("تناسب عالی با پکیج بازطراحی و ارتقای عملکرد اوروم‌سیما");
  } else {
    serviceFit = 65; // Ongoing SEO or catalogue enhancements
  }

  // 4. Calculate Final Opportunity Score (0-100)
  // We want to prioritize businesses that:
  // - Have high business potential (legitimate, active, can pay)
  // - Have high service fit
  // - Need improvement (lower website quality creates higher redesign urgency, but no website requires confirmed legitimacy)
  let opportunityScore: number;

  if (!input.hasWebsite) {
    // Formula for businesses without a website:
    // Opportunity = (BusinessPotential * 0.6) + (ServiceFit * 0.4)
    opportunityScore = Math.round(businessPotential * 0.6 + serviceFit * 0.4);
  } else {
    // Formula for businesses with existing website:
    // Redesign Urgency = (100 - websiteQuality)
    // Opportunity = (Urgency * 0.45) + (BusinessPotential * 0.35) + (ServiceFit * 0.20)
    const redesignUrgency = 100 - websiteQuality;
    opportunityScore = Math.round(
      redesignUrgency * 0.45 + businessPotential * 0.35 + serviceFit * 0.2
    );
  }

  // Apply AI Assessment refinement if available
  if (input.aiAssessment) {
    if (typeof input.aiAssessment.opportunityScore === "number") {
      // Blend 70% deterministic, 30% AI refinement
      opportunityScore = Math.round(opportunityScore * 0.7 + (input.aiAssessment as any).opportunityScore * 0.3);
    }
    if (input.aiAssessment.reasons && input.aiAssessment.reasons.length > 0) {
      reasons.push(...input.aiAssessment.reasons);
    }
  }

  opportunityScore = Math.min(Math.max(opportunityScore, 5), 98);

  const explanation = reasons.join(" • ");

  return {
    businessPotentialScore: businessPotential,
    websiteQualityScore: websiteQuality,
    serviceFitScore: serviceFit,
    opportunityScore,
    explanation,
  };
}
