import fs from "node:fs";
import path from "node:path";
import logger from "@/lib/logger";

export interface OutreachSettings {
  rootTemplateFa: string;
  rootTemplateEn: string;
  whatsappNumber: string;
  telegramUrl: string;
  telegramHandle: string;
  email: string;
  updatedAt: string;
}

export const DEFAULT_OUTREACH_SETTINGS: OutreachSettings = {
  rootTemplateFa:
    "سلام! ما در اروم سیما دقیقاً نیاز شما رو درک کردیم. قبل از هر پرداخت، طراحی اولیه رو برای شما آماده میکنیم. وقتی شما تأیید کردید، هزینه دریافت میشه. سایت، اپلیکیشن، لوگو یا هر محتوایی که لازم دارید رو با کیفیت بالا تحویل میدیم. همین حالا به ما سر بزنید و با خیال راحت قدم بعدی رو بردارید.",
  rootTemplateEn:
    "Hello! At UrumSima, we understand your exact needs. Before any payment, we prepare the initial design/preview for you. Payment is only collected once you approve it. We deliver high-quality websites, applications, logos, or any digital content you need. Connect with us today and take the next step with complete confidence.",
  whatsappNumber: "+989339455473",
  telegramUrl: "https://t.me/Urumsimaa",
  telegramHandle: "@Urumsimaa",
  email: "urum.sima.team@gmail.com",
  updatedAt: new Date().toISOString(),
};

const SETTINGS_FILE_PATH = path.resolve(process.cwd(), "storage", "outreach-settings.json");

/**
 * Loads current outreach settings from persistent storage, falling back to defaults
 */
export function getOutreachSettings(): OutreachSettings {
  try {
    if (fs.existsSync(SETTINGS_FILE_PATH)) {
      const raw = fs.readFileSync(SETTINGS_FILE_PATH, "utf-8");
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_OUTREACH_SETTINGS,
        ...parsed,
      };
    }
  } catch (err: any) {
    logger.warn(`[OutreachSettings] Failed to read settings file, using defaults: ${err.message}`);
  }
  return { ...DEFAULT_OUTREACH_SETTINGS };
}

/**
 * Persists updated outreach settings
 */
export function saveOutreachSettings(partial: Partial<OutreachSettings>): OutreachSettings {
  try {
    const current = getOutreachSettings();
    const merged: OutreachSettings = {
      ...current,
      ...partial,
      updatedAt: new Date().toISOString(),
    };

    const dir = path.dirname(SETTINGS_FILE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(SETTINGS_FILE_PATH, JSON.stringify(merged, null, 2), "utf-8");
    logger.info(`[OutreachSettings] Successfully saved outreach settings to ${SETTINGS_FILE_PATH}`);
    return merged;
  } catch (err: any) {
    logger.error(`[OutreachSettings] Failed to write settings file: ${err.message}`);
    throw err;
  }
}

/**
 * Resets outreach settings to factory defaults
 */
export function resetOutreachSettings(): OutreachSettings {
  return saveOutreachSettings(DEFAULT_OUTREACH_SETTINGS);
}
