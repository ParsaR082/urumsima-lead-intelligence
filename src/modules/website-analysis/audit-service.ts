import { chromium } from "playwright";
import { validateSafeUrl } from "@/lib/security/ssrf";
import prisma from "@/lib/db/prisma";
import { calculateOpportunityScore } from "@/modules/ai-scoring/scoring";
import { calculateBusinessOpportunityScore } from "@/modules/scoring/opportunity-scoring";
import path from "node:path";
import fs from "node:fs/promises";
import logger from "@/lib/logger";

export interface AuditFinding {
  title: string;
  explanation: string;
  severity: "critical" | "high" | "medium" | "low" | "info";
  evidence?: string;
  recommendedFix?: string;
  isAiInterpreted?: boolean;
}

export interface WebsiteAuditResult {
  url: string;
  httpStatus: number | null;
  responseTimeMs: number;
  hasHttps: boolean;
  pageTitle: string | null;
  metaDescription: string | null;
  h1: string | null;
  hasViewportMeta: boolean;
  hasOpenGraph: boolean;
  hasContactForm: boolean;
  hasWhatsAppCta: boolean;
  hasEcommerceSignals: boolean;
  hasMultilingualSignals: boolean;
  imageAltCoveragePercent: number;
  screenshotPath?: string;
  technicalScore: number;
  seoScore: number;
  performanceScore: number;
  accessibilityScore: number;
  bestPracticesScore: number;
  findings: AuditFinding[];
  evidence: Record<string, any>;
}

export async function runWebsiteAudit(
  leadId: string,
  rawUrl: string,
  allowLocalhost: boolean = false
): Promise<WebsiteAuditResult> {
  const ssrfCheck = await validateSafeUrl(rawUrl, allowLocalhost);
  if (!ssrfCheck.isValid || !ssrfCheck.normalizedUrl) {
    throw new Error(`SSRF Validation Rejected: ${ssrfCheck.reason}`);
  }

  const targetUrl = ssrfCheck.normalizedUrl;
  const startTime = Date.now();
  const findings: AuditFinding[] = [];
  const evidence: Record<string, any> = {};

  let httpStatus: number | null = null;
  let responseTimeMs = 0;
  const hasHttps = targetUrl.startsWith("https://");

  if (!hasHttps) {
    findings.push({
      title: "عدم استفاده از پروتکل امن HTTPS",
      explanation: "سایت از پروتکل ناامن HTTP استفاده می‌کند که موجب نمایش هشدار در مرورگر و افت سئو می‌شود.",
      severity: "critical",
      recommendedFix: "نصب گواهینامه رایگان SSL/TLS و هدایت خودکار تمام ترافیک به HTTPS",
    });
  }

  // 1. Initial HTTP Fetch & Reachability check
  try {
    const fetchStart = Date.now();
    const resp = await fetch(targetUrl, {
      method: "GET",
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 UrumSimaLeadAudit/1.0",
      },
      signal: AbortSignal.timeout(15000),
      redirect: "follow",
    });
    responseTimeMs = Date.now() - fetchStart;
    httpStatus = resp.status;
    evidence.finalUrl = resp.url;
    evidence.redirected = resp.redirected;

    if (httpStatus >= 400) {
      findings.push({
        title: `خطای دسترسی وب‌سایت (کد وضعیت ${httpStatus})`,
        explanation: `سرور سایت با خطای ${httpStatus} پاسخ داد. مشتریان احتمالی نمی‌توانند صفحات سایت را مشاهده کنند.`,
        severity: "critical",
        evidence: `HTTP ${httpStatus}`,
        recommendedFix: "بررسی تنظیمات وب‌سرور، DNS و اطمینان از سلامت هاستینگ",
      });
    } else if (responseTimeMs > 2500) {
      findings.push({
        title: "زمان پاسخدهی کند سرور (TTFB بالا)",
        explanation: `پاسخ اولیه سرور ${responseTimeMs} میلی‌ثانیه به طول انجامید که بیش از حد استاندارد است.`,
        severity: "high",
        evidence: `${responseTimeMs}ms`,
        recommendedFix: "بهینه‌سازی پایگاه داده، فعال‌سازی کش سرور یا انتقال به هاست باکیفیت‌تر",
      });
    }
  } catch (err: any) {
    findings.push({
      title: "عدم دسترسی به وب‌سایت یا قطعی سرور",
      explanation: `تلاش برای اتصال به سایت ناموفق بود: ${err.message}`,
      severity: "critical",
      evidence: err.message,
      recommendedFix: "بررسی ثبت دامنه، سرورهای نام (DNS) و فعال بودن هاست",
    });

    // Save failed audit to database
    await recordAuditFailure(leadId, targetUrl, findings, err.message);
    throw err;
  }

  // 2. Headless Browser Check via Playwright
  let browser = null;
  let pageTitle: string | null = null;
  let metaDescription: string | null = null;
  let h1Text: string | null = null;
  let hasViewportMeta = false;
  let hasOpenGraph = false;
  let hasContactForm = false;
  let hasWhatsAppCta = false;
  let hasEcommerceSignals = false;
  let hasMultilingualSignals = false;
  let imageAltCoverage = 100;
  let screenshotRelativePath: string | undefined;
  let extractedSocials: {
    instagram: string | null;
    facebook: string | null;
    whatsapp: string | null;
    linkedin: string | null;
    email: string | null;
    phone: string | null;
  } = { instagram: null, facebook: null, whatsapp: null, linkedin: null, email: null, phone: null };

  try {
    browser = await chromium.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
    });

    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    });

    const page = await context.newPage();
    await page.goto(targetUrl, { waitUntil: "domcontentloaded", timeout: 20000 });

    // Page Title
    pageTitle = await page.title();
    if (!pageTitle || pageTitle.trim().length === 0) {
      findings.push({
        title: "عنوان صفحه (Title Tag) تعریف نشده است",
        explanation: "تگ تایتل اصلی‌ترین فاکتور سئوی درون‌صفحه‌ای است و فقدان آن مانع رتبه‌گیری در نتایج گوگل می‌شود.",
        severity: "high",
        recommendedFix: "افزودن تگ تایتل جذاب و مرتبط بین ۵۰ تا ۶۰ کاراکتر شامل کلمه کلیدی اصلی کسب‌وکار",
      });
    }

    // Meta Description
    metaDescription = await page
      .$eval('meta[name="description"]', (el) => el.getAttribute("content"))
      .catch(() => null);

    if (!metaDescription) {
      findings.push({
        title: "فاقد توضیحات متا (Meta Description)",
        explanation: "سایت فاقد توضیحات متای بهینه‌شده برای نتایج جستجوی گوگل است که موجب کاهش نرخ کلیک (CTR) می‌شود.",
        severity: "medium",
        recommendedFix: "نوشتن توضیحات متای ترغیب‌کننده بین ۱۲۰ تا ۱۶۰ کاراکتر برای صفحات مهم",
      });
    }

    // Viewport Meta (Mobile usability)
    const viewportTag = await page.$('meta[name="viewport"]');
    hasViewportMeta = !!viewportTag;
    if (!hasViewportMeta) {
      findings.push({
        title: "عدم بهینه‌سازی برای دستگاه‌های تلفن همراه (عدم وجود تگ Viewport)",
        explanation: "سایت به درستی روی گوشی‌های هوشمند تنظیم نمی‌شود و فونت‌ها و المان‌ها بسیار ریز نمایش داده می‌شوند.",
        severity: "critical",
        recommendedFix: "طراحی ریسپانسیو اختصاصی و افزودن تگ استاندارد viewport",
      });
    }

    // H1 Heading
    h1Text = await page
      .$eval("h1", (el) => el.textContent?.trim() || null)
      .catch(() => null);

    if (!h1Text) {
      findings.push({
        title: "نبود سرتیتر اصلی H1 در ساختار صفحه",
        explanation: "موتورهای جستجو برای درک موضوع اصلی کسب‌وکار به تگ H1 تکیه می‌کنند.",
        severity: "medium",
        recommendedFix: "تعریف یک تگ H1 واضح و توصیف‌کننده در بخش بالایی صفحه اصلی",
      });
    }

    // OpenGraph
    const ogTitle = await page
      .$eval('meta[property="og:title"]', (el) => el.getAttribute("content"))
      .catch(() => null);
    hasOpenGraph = !!ogTitle;

    // Contact Form / CTA
    const hasForm = await page.$eval("form", () => true).catch(() => false);
    const bodyText = (await page.textContent("body").catch(() => "")) || "";
    hasContactForm = hasForm || /contact|تماس|ارتباط|message/i.test(bodyText);

    // WhatsApp / Chat CTA
    hasWhatsAppCta =
      (await page
        .$eval('a[href*="whatsapp.com"], a[href*="wa.me"]', () => true)
        .catch(() => false)) || /واتساپ|whatsapp/i.test(bodyText);

    // Deep Social Media & Contact extraction from live website DOM
    extractedSocials = await page.evaluate(() => {
      const links = Array.from(document.querySelectorAll("a[href]")).map((a) => (a as HTMLAnchorElement).href);
      let instagram: string | null = null;
      let facebook: string | null = null;
      let whatsapp: string | null = null;
      let linkedin: string | null = null;
      let email: string | null = null;
      let phone: string | null = null;

      for (const href of links) {
        if (!instagram && href.includes("instagram.com/")) {
          const m = href.match(/https?:\/\/(?:www\.)?instagram\.com\/([a-zA-Z0-9_.-]+)/i);
          if (m && !["p", "reel", "explore", "stories"].includes(m[1].toLowerCase())) {
            instagram = `https://instagram.com/${m[1]}`;
          }
        }
        if (!facebook && href.includes("facebook.com/")) {
          const m = href.match(/https?:\/\/(?:www\.)?facebook\.com\/([a-zA-Z0-9_.-]+)/i);
          if (m && !["sharer", "share", "tr"].includes(m[1].toLowerCase())) {
            facebook = href;
          }
        }
        if (!whatsapp && (href.includes("wa.me/") || href.includes("whatsapp.com/send"))) {
          const m = href.match(/(?:wa\.me\/|phone=)([0-9+]+)/i);
          if (m) whatsapp = m[1];
        }
        if (!linkedin && href.includes("linkedin.com/company/")) {
          linkedin = href;
        }
        if (!email && href.startsWith("mailto:")) {
          email = href.replace(/^mailto:/i, "").split("?")[0].trim().toLowerCase();
        }
        if (!phone && href.startsWith("tel:")) {
          phone = href.replace(/^tel:/i, "").trim();
        }
      }
      return { instagram, facebook, whatsapp, linkedin, email, phone };
    });

    if (!hasContactForm && !hasWhatsAppCta) {
      findings.push({
        title: "فقدان کانال تماس سریع یا فرم ارتباط آنلاین",
        explanation: "بازدیدکنندگان هیچ راه ساده و تعاملی برای ارسال پیام یا درخواست استعلام قیمت ندارند.",
        severity: "high",
        recommendedFix: "افزودن دکمه ارتباط مستقیم واتساپ و فرم استعلام سریع با رابط کاربری روان",
      });
    }

    // Ecommerce signals
    const hasCart = await page
      .$eval('.cart, #cart, [href*="cart"], [href*="checkout"], button:has-text("سبد خرید"), button:has-text("خرید")', () => true)
      .catch(() => false);
    hasEcommerceSignals = hasCart || /سبد خرید|افزودن به سبد|checkout|add to cart/i.test(bodyText);

    // Multilingual signals
    hasMultilingualSignals =
      (await page.$eval('[href*="/en"], [href*="/de"], [href*="/fa"], .language-switcher', () => true).catch(() => false)) ||
      /fa|en|de|fr|ar/i.test(await page.getAttribute("html", "lang").catch(() => "") || "");

    // Image Alt Coverage
    const imgEvaluation = await page.evaluate(() => {
      const images = Array.from(document.querySelectorAll("img"));
      if (images.length === 0) return { total: 0, withAlt: 0 };
      const withAlt = images.filter((img) => img.hasAttribute("alt") && img.getAttribute("alt")?.trim() !== "").length;
      return { total: images.length, withAlt };
    });

    if (imgEvaluation.total > 0) {
      imageAltCoverage = Math.round((imgEvaluation.withAlt / imgEvaluation.total) * 100);
      if (imageAltCoverage < 50) {
        findings.push({
          title: "پوشش ضعیف متن جایگزین تصاویر (Alt Tags)",
          explanation: `تنها ${imageAltCoverage}٪ از تصاویر سایت دارای متن جایگزین هستند که سئوی تصاویر و دسترس‌پذیری را کاهش می‌دهد.`,
          severity: "low",
          evidence: `${imgEvaluation.withAlt} از ${imgEvaluation.total} تصویر`,
          recommendedFix: "تکمیل صفت alt برای تمام تصاویر محصولات و کاتالوگ",
        });
      }
    }

    // Capture screenshot
    try {
      const screenshotFilename = `screenshot_${leadId}_${Date.now()}.jpg`;
      const screenshotDir = path.join(process.cwd(), "storage", "screenshots");
      await fs.mkdir(screenshotDir, { recursive: true });
      const fullScreenshotPath = path.join(screenshotDir, screenshotFilename);
      await page.screenshot({ path: fullScreenshotPath, type: "jpeg", quality: 80 });
      screenshotRelativePath = `/storage/screenshots/${screenshotFilename}`;
    } catch (err: any) {
      logger.warn("Could not capture screenshot", { error: err.message });
    }
  } finally {
    if (browser) {
      await browser.close().catch(() => {});
    }
  }

  // Calculate Sub-scores based on evidence
  let technicalScore = 100;
  if (!hasHttps) technicalScore -= 30;
  if (responseTimeMs > 2000) technicalScore -= 25;
  else if (responseTimeMs > 1000) technicalScore -= 10;
  if (!hasViewportMeta) technicalScore -= 35;
  technicalScore = Math.max(technicalScore, 10);

  let seoScore = 100;
  if (!pageTitle) seoScore -= 35;
  if (!metaDescription) seoScore -= 20;
  if (!h1Text) seoScore -= 20;
  if (!hasOpenGraph) seoScore -= 10;
  if (imageAltCoverage < 60) seoScore -= 15;
  seoScore = Math.max(seoScore, 10);

  const performanceScore = responseTimeMs < 500 ? 90 : responseTimeMs < 1200 ? 75 : responseTimeMs < 2500 ? 50 : 25;
  const accessibilityScore = hasViewportMeta && imageAltCoverage > 70 ? 85 : 45;
  const bestPracticesScore = hasHttps && hasOpenGraph ? 85 : 50;

  evidence.pageTitle = pageTitle;
  evidence.h1 = h1Text;
  evidence.responseTimeMs = responseTimeMs;
  evidence.hasEcommerceSignals = hasEcommerceSignals;
  evidence.hasWhatsAppCta = hasWhatsAppCta;
  evidence.hasContactForm = hasContactForm;

  // 3. Persist Audit into PostgreSQL (Supports V2 Opportunity and V1 Lead)
  const oppTarget = await prisma.opportunity.findUnique({
    where: { id: leadId },
    include: { businessLead: true },
  });
  const currentLead = !oppTarget ? await prisma.lead.findUnique({ where: { id: leadId } }) : null;

  const audit = await prisma.websiteAudit.create({
    data: {
      opportunityId: oppTarget ? oppTarget.id : undefined,
      leadId: currentLead ? currentLead.id : undefined,
      status: "COMPLETED",
      startedAt: new Date(startTime),
      completedAt: new Date(),
      pageCount: 1,
      technicalScore,
      performanceScore,
      accessibilityScore,
      bestPracticesScore,
      seoScore,
      metrics: {
        responseTimeMs,
        hasHttps,
        hasViewportMeta,
        imageAltCoveragePercent: imageAltCoverage,
      },
      findings: findings as any,
      evidence: {
        ...evidence,
        screenshotUrl: screenshotRelativePath,
      },
      toolVersions: {
        engine: "Playwright Chromium",
        auditVersion: "2.0.0",
      },
    },
  });

  // Handle V2 Opportunity Record
  if (oppTarget && oppTarget.businessLead) {
    const bLead = oppTarget.businessLead;
    const oppScores = calculateBusinessOpportunityScore({
      hasWebsite: true,
      hasPhone: !!bLead.phone || !!extractedSocials.phone,
      hasEmail: !!bLead.email || !!extractedSocials.email,
      hasAddress: !!oppTarget.address,
      hasSocialChannels: !!(bLead.instagramUrl || bLead.facebookUrl || bLead.whatsappPhone || extractedSocials.instagram || extractedSocials.facebook || extractedSocials.whatsapp),
      industryKey: bLead.industryKey || undefined,
      auditScores: {
        performanceScore,
        seoScore,
        accessibilityScore,
        bestPracticesScore,
        hasBrokenElements: findings.some((f) => f.severity === "critical"),
        hasEcommerceSignals,
      },
    });

    const bLeadUpdate: any = {
      officialWebsiteUrl: targetUrl,
      websiteStatus: "WEBSITE_CONFIRMED_EXISTS",
      websiteQualityScore: performanceScore,
      businessPotentialScore: oppScores.businessPotentialScore,
      serviceFitScore: oppScores.serviceFitScore,
      opportunityScore: oppScores.opportunityScore,
      lastAuditedAt: new Date(),
    };

    if (extractedSocials.instagram && !bLead.instagramUrl) bLeadUpdate.instagramUrl = extractedSocials.instagram;
    if (extractedSocials.facebook && !bLead.facebookUrl) bLeadUpdate.facebookUrl = extractedSocials.facebook;
    if (extractedSocials.whatsapp && !bLead.whatsappPhone) bLeadUpdate.whatsappPhone = extractedSocials.whatsapp;
    if (extractedSocials.email && !bLead.email) bLeadUpdate.email = extractedSocials.email;
    if (extractedSocials.phone && !bLead.phone) bLeadUpdate.phone = extractedSocials.phone;

    await prisma.businessLeadDetails.update({
      where: { id: bLead.id },
      data: bLeadUpdate,
    });

    const newPriority = oppScores.opportunityScore >= 75 ? "HIGH" : oppScores.opportunityScore >= 50 ? "MEDIUM" : "LOW";
    await prisma.opportunity.update({
      where: { id: oppTarget.id },
      data: {
        scoreOverall: oppScores.opportunityScore,
        scoreExplanation: oppScores.explanation,
        priority: newPriority,
        lastVerifiedAt: new Date(),
      },
    });

    // Save extracted contacts
    if (extractedSocials.instagram) {
      await prisma.contact.create({
        data: {
          opportunityId: oppTarget.id,
          type: "INSTAGRAM",
          value: extractedSocials.instagram,
          sourceUrl: targetUrl,
          sourceProvider: "WEBSITE_AUDIT",
          isPublicBusinessContact: true,
        },
      }).catch(() => {});
    }
    if (extractedSocials.facebook) {
      await prisma.contact.create({
        data: {
          opportunityId: oppTarget.id,
          type: "FACEBOOK",
          value: extractedSocials.facebook,
          sourceUrl: targetUrl,
          sourceProvider: "WEBSITE_AUDIT",
          isPublicBusinessContact: true,
        },
      }).catch(() => {});
    }
    if (extractedSocials.whatsapp) {
      await prisma.contact.create({
        data: {
          opportunityId: oppTarget.id,
          type: "WHATSAPP",
          value: extractedSocials.whatsapp,
          sourceUrl: targetUrl,
          sourceProvider: "WEBSITE_AUDIT",
          isPublicBusinessContact: true,
        },
      }).catch(() => {});
    }

    await prisma.activity.create({
      data: {
        opportunityId: oppTarget.id,
        type: "WEBSITE_AUDITED",
        description: `ممیزی وب‌سایت با موفقیت انجام شد. امتیاز فنی: ${technicalScore}، امتیاز سئو: ${seoScore}.`,
        metadata: {
          auditId: audit.id,
          findingsCount: findings.length,
          opportunityScore: oppScores.opportunityScore,
        },
      },
    });
  }

  // Update Lead's lastAuditedAt, websiteStatus, and recalculate Opportunity Score (Legacy)
  if (currentLead) {
    const updatedScores = calculateOpportunityScore({
      hasWebsite: true,
      hasPhone: !!currentLead.phone,
      hasEmail: !!currentLead.email,
      hasAddress: !!currentLead.address,
      auditScores: {
        performanceScore,
        seoScore,
        accessibilityScore,
        bestPracticesScore,
        hasBrokenElements: findings.some((f) => f.severity === "critical"),
        hasEcommerceSignals,
      },
    });

    const leadUpdateData: any = {
      lastAuditedAt: new Date(),
      websiteStatus: "REACHABLE",
      businessPotentialScore: updatedScores.businessPotentialScore,
      websiteQualityScore: updatedScores.websiteQualityScore,
      serviceFitScore: updatedScores.serviceFitScore,
      opportunityScore: updatedScores.opportunityScore,
      scoreExplanation: updatedScores.explanation,
    };

    if (extractedSocials.instagram && !currentLead.instagramUrl) {
      leadUpdateData.instagramUrl = extractedSocials.instagram;
    }
    if (extractedSocials.facebook && !currentLead.facebookUrl) {
      leadUpdateData.facebookUrl = extractedSocials.facebook;
    }
    if (extractedSocials.whatsapp && !currentLead.whatsappPhone) {
      leadUpdateData.whatsappPhone = extractedSocials.whatsapp;
    }
    if (extractedSocials.email && !currentLead.email) {
      leadUpdateData.email = extractedSocials.email;
    }
    if (extractedSocials.phone && !currentLead.phone) {
      leadUpdateData.phone = extractedSocials.phone;
    }

    await prisma.lead.update({
      where: { id: leadId },
      data: leadUpdateData,
    });

    if (extractedSocials.instagram) {
      await prisma.contact.create({
        data: {
          leadId,
          type: "INSTAGRAM",
          value: extractedSocials.instagram,
          sourceUrl: targetUrl,
          sourceProvider: "WEBSITE_AUDIT",
          isPublicBusinessContact: true,
        },
      }).catch(() => {});
    }
    if (extractedSocials.facebook) {
      await prisma.contact.create({
        data: {
          leadId,
          type: "FACEBOOK",
          value: extractedSocials.facebook,
          sourceUrl: targetUrl,
          sourceProvider: "WEBSITE_AUDIT",
          isPublicBusinessContact: true,
        },
      }).catch(() => {});
    }
    if (extractedSocials.whatsapp) {
      await prisma.contact.create({
        data: {
          leadId,
          type: "WHATSAPP",
          value: extractedSocials.whatsapp,
          sourceUrl: targetUrl,
          sourceProvider: "WEBSITE_AUDIT",
          isPublicBusinessContact: true,
        },
      }).catch(() => {});
    }

    // Also update Website record if present
    const websiteRecord = await prisma.website.findFirst({ where: { leadId } });
    if (websiteRecord) {
      await prisma.website.update({
        where: { id: websiteRecord.id },
        data: {
          httpStatus,
          status: "AUDITED",
          lastCheckedAt: new Date(),
          metadata: {
            title: pageTitle,
            hasHttps,
            responseTimeMs,
          },
        },
      });
    }

    // Record activity
    await prisma.activity.create({
      data: {
        leadId,
        type: "WEBSITE_AUDITED",
        description: `ممیزی وب‌سایت با موفقیت انجام شد. امتیاز فنی: ${technicalScore}، امتیاز سئو: ${seoScore}.`,
        metadata: {
          auditId: audit.id,
          findingsCount: findings.length,
          opportunityScore: updatedScores.opportunityScore,
        },
      },
    });
  }

  return {
    url: targetUrl,
    httpStatus,
    responseTimeMs,
    hasHttps,
    pageTitle,
    metaDescription,
    h1: h1Text,
    hasViewportMeta,
    hasOpenGraph,
    hasContactForm,
    hasWhatsAppCta,
    hasEcommerceSignals,
    hasMultilingualSignals,
    imageAltCoveragePercent: imageAltCoverage,
    screenshotPath: screenshotRelativePath,
    technicalScore,
    seoScore,
    performanceScore,
    accessibilityScore,
    bestPracticesScore,
    findings,
    evidence,
  };
}

async function recordAuditFailure(
  leadId: string,
  url: string,
  findings: AuditFinding[],
  errorMessage: string
) {
  try {
    const opp = await prisma.opportunity.findUnique({
      where: { id: leadId },
      include: { businessLead: true },
    });

    if (opp) {
      await prisma.websiteAudit.create({
        data: {
          opportunityId: opp.id,
          status: "FAILED",
          startedAt: new Date(),
          completedAt: new Date(),
          findings: findings as any,
          errorMessage,
        },
      });

      if (opp.businessLead) {
        await prisma.businessLeadDetails.update({
          where: { id: opp.businessLead.id },
          data: {
            websiteStatus: "WEBSITE_CONFIRMED_UNAVAILABLE",
          },
        });
      }
      await prisma.opportunity.update({
        where: { id: opp.id },
        data: { lastVerifiedAt: new Date() },
      });
      return;
    }

    await prisma.websiteAudit.create({
      data: {
        leadId,
        status: "FAILED",
        startedAt: new Date(),
        completedAt: new Date(),
        findings: findings as any,
        errorMessage,
      },
    });

    await prisma.lead.update({
      where: { id: leadId },
      data: {
        websiteStatus: "UNREACHABLE",
        lastAuditedAt: new Date(),
      },
    }).catch(() => {});
  } catch (err: any) {
    logger.error("Failed to record audit failure in db", { error: err.message });
  }
}

