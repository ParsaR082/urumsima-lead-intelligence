import prisma from "@/lib/db/prisma";
import { SourceHealthCheckResult } from "./types";
import logger from "@/lib/logger";

const STANDARD_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";

export async function testSourceConnection(sourceId: string): Promise<SourceHealthCheckResult> {
  const start = Date.now();
  const testedAt = new Date();

  const source = await prisma.sourceRegistry.findUnique({
    where: { id: sourceId },
  });

  if (!source) {
    return {
      sourceId,
      status: "ERROR",
      message: `منبع با شناسه ${sourceId} در پایگاه داده یافت نشد.`,
      testedAt,
    };
  }

  // 1. Manual-only sources
  if (source.accessMode === "MANUAL_RESEARCH_ONLY" || source.accessMode === "MANUAL_IMPORT_ONLY") {
    return {
      sourceId,
      status: "MANUAL_ONLY",
      message: "این منبع صرفاً برای پژوهش و ثبت دستی یا واردسازی فایل اکسل/CSV است؛ اتصال خودکار برای حفظ قوانین دسترسی ندارد.",
      testedAt,
    };
  }

  // 2. Sources requiring API Keys
  if (source.authType === "API_KEY" || source.authType === "OAUTH2") {
    const envKeys = (source.envKeyNames as string[]) || [];
    const missingKeys = envKeys.filter((k) => !process.env[k]);

    if (missingKeys.length > 0) {
      return {
        sourceId,
        status: "NEEDS_CREDENTIALS",
        message: `برای فعال‌سازی و برقراری ارتباط، متغیرهای محیطی [${missingKeys.join(", ")}] باید در تنظیمات سرور یا فایل .env پیکربندی شوند.`,
        testedAt,
      };
    }
  }

  // 3. Automated checks for implemented live providers
  try {
    switch (sourceId) {
      case "BIZ-F01": {
        // OpenStreetMap Nominatim status check
        const res = await fetch("https://nominatim.openstreetmap.org/status.php", {
          headers: { "User-Agent": STANDARD_UA },
          signal: AbortSignal.timeout(5000),
        });
        const latencyMs = Date.now() - start;
        if (res.ok) {
          await updateSourceHealth(sourceId, "HEALTHY", null);
          return {
            sourceId,
            status: "HEALTHY",
            latencyMs,
            message: "ارتباط با شبکه جهانی OpenStreetMap و Nominatim کاملاً برقرار و فعال است.",
            testedAt,
          };
        }
        throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      }

      case "BIZ-F02": {
        // Wikidata SPARQL endpoint check
        const testSparql = "SELECT * WHERE { ?s ?p ?o } LIMIT 1";
        const url = `https://query.wikidata.org/sparql?query=${encodeURIComponent(testSparql)}&format=json`;
        const res = await fetch(url, {
          headers: {
            "User-Agent": "UrumSimaIntelligence/2.0 (info@urumsima.local)",
            Accept: "application/sparql-results+json",
          },
          signal: AbortSignal.timeout(7000),
        });
        const latencyMs = Date.now() - start;
        if (res.ok) {
          await updateSourceHealth(sourceId, "HEALTHY", null);
          return {
            sourceId,
            status: "HEALTHY",
            latencyMs,
            message: "سرویس پرس‌وجوی ساختاریافته Wikidata SPARQL در دسترس است.",
            testedAt,
          };
        }
        throw new Error(`HTTP ${res.status}`);
      }

      case "BIZ-F04": {
        // SEC EDGAR API test
        const res = await fetch("https://data.sec.gov/submissions/CIK0000320193.json", {
          headers: {
            "User-Agent": process.env.SEC_EDGAR_USER_AGENT || "UrumSimaLead contact@urumsima.local",
            Accept: "application/json",
          },
          signal: AbortSignal.timeout(6000),
        });
        const latencyMs = Date.now() - start;
        if (res.ok) {
          await updateSourceHealth(sourceId, "HEALTHY", null);
          return {
            sourceId,
            status: "HEALTHY",
            latencyMs,
            message: "سرویس داده‌های عمومی شرکت‌های آمریکایی SEC EDGAR فعال است.",
            testedAt,
          };
        }
        throw new Error(`HTTP ${res.status}`);
      }

      case "PRJ-F02": {
        // TED EU Tenders search API test
        const res = await fetch("https://api.ted.europa.eu/v3/notices/search", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "User-Agent": STANDARD_UA,
          },
          body: JSON.stringify({ q: "software", limit: 1 }),
          signal: AbortSignal.timeout(7000),
        });
        const latencyMs = Date.now() - start;
        if (res.ok || res.status === 200 || res.status === 204) {
          await updateSourceHealth(sourceId, "HEALTHY", null);
          return {
            sourceId,
            status: "HEALTHY",
            latencyMs,
            message: "ارتباط با درگاه رسمی مناقصات و پروژه‌های دولتی اتحادیه اروپا (TED) برقرار است.",
            testedAt,
          };
        }
        throw new Error(`HTTP ${res.status}`);
      }

      case "PRJ-F04": {
        // Remotive API test
        const res = await fetch("https://remotive.com/api/remote-jobs?limit=1", {
          headers: { "User-Agent": STANDARD_UA },
          signal: AbortSignal.timeout(6000),
        });
        const latencyMs = Date.now() - start;
        if (res.ok) {
          await updateSourceHealth(sourceId, "HEALTHY", null);
          return {
            sourceId,
            status: "HEALTHY",
            latencyMs,
            message: "فید زنده پروژه‌ها و فرصت‌های ریموت Remotive متصل است.",
            testedAt,
          };
        }
        throw new Error(`HTTP ${res.status}`);
      }

      case "PRJ-F05": {
        // Arbeitnow European jobs & contracts API test
        const res = await fetch("https://www.arbeitnow.com/api/job-board-api?page=1", {
          headers: { "User-Agent": STANDARD_UA },
          signal: AbortSignal.timeout(6000),
        });
        const latencyMs = Date.now() - start;
        if (res.ok) {
          await updateSourceHealth(sourceId, "HEALTHY", null);
          return {
            sourceId,
            status: "HEALTHY",
            latencyMs,
            message: "درگاه فرصت‌های کاری و قراردادی اروپا Arbeitnow متصل است.",
            testedAt,
          };
        }
        throw new Error(`HTTP ${res.status}`);
      }

      case "AI-F01": {
        // Google Gemini API smoke test
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
          return {
            sourceId,
            status: "NEEDS_CREDENTIALS",
            message: "کلید GEMINI_API_KEY یافت نشد. برای فعال‌سازی تحلیل‌های هوش مصنوعی کلید را در .env قرار دهید.",
            testedAt,
          };
        }

        const { GoogleGenAI } = await import("@google/genai");
        const ai = new GoogleGenAI({ apiKey });
        const modelName = process.env.GEMINI_MODEL || "gemini-3.5-flash";

        const response = await ai.models.generateContent({
          model: modelName,
          contents: "ping",
        });

        const latencyMs = Date.now() - start;
        if (response.text) {
          await updateSourceHealth(sourceId, "HEALTHY", null);
          return {
            sourceId,
            status: "HEALTHY",
            latencyMs,
            message: `اتصال به موتور هوش مصنوعی Google Gemini با موفقیت برقرار شد (${modelName}).`,
            testedAt,
          };
        }
        throw new Error("پاسخی از مدل دریافت نشد.");
      }

      case "AUD-F01": {
        // Playwright Chromium check
        const { chromium } = await import("playwright");
        const browser = await chromium.launch({
          headless: true,
          args: ["--no-sandbox", "--disable-setuid-sandbox"],
        });
        const version = browser.version();
        await browser.close();
        const latencyMs = Date.now() - start;
        await updateSourceHealth(sourceId, "HEALTHY", null);
        return {
          sourceId,
          status: "HEALTHY",
          latencyMs,
          message: `مرورگر بدون‌سر Playwright Chromium آماده به کار است (نسخه ${version}).`,
          testedAt,
        };
      }

      default: {
        return {
          sourceId,
          status: "UNKNOWN",
          message: "تست خودکار اختصاصی برای این منبع تعریف نشده است یا در وضعیت بررسی مقررات دسترسی قرار دارد.",
          testedAt,
        };
      }
    }
  } catch (err: any) {
    const latencyMs = Date.now() - start;
    await updateSourceHealth(sourceId, "ERROR", err.message);
    return {
      sourceId,
      status: "ERROR",
      latencyMs,
      message: `خطا در برقراری ارتباط: ${err.message}`,
      testedAt,
    };
  }
}

async function updateSourceHealth(sourceId: string, status: any, errorMsg: string | null) {
  try {
    await prisma.sourceRegistry.update({
      where: { id: sourceId },
      data: {
        lastHealthStatus: status,
        lastTestedAt: new Date(),
        lastErrorMessage: errorMsg,
      },
    });
  } catch (e: any) {
    logger.warn(`Could not update source health in DB: ${e.message}`);
  }
}
