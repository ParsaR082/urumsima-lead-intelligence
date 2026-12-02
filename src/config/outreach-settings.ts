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

/**
 * Formats the exact Persian root message with a personalized greeting using the recipient's name
 * and appends the configured contact channels. No extra AI fluff is added.
 */
export function buildExactRootMessageFa(recipientName?: string | null): string {
  const settings = getOutreachSettings();
  const cleanName = (recipientName || "").trim();
  const greeting = cleanName ? `سلام ${cleanName} عزیز!` : "سلام!";

  let baseBody = (settings.rootTemplateFa || DEFAULT_OUTREACH_SETTINGS.rootTemplateFa).trim();
  if (/^سلام[!،,\s]*/.test(baseBody)) {
    baseBody = baseBody.replace(/^سلام[!،,\s]*/, `${greeting} `);
  } else {
    baseBody = `${greeting}\n\n${baseBody}`;
  }

  return `${baseBody}

💬 واتساپ: ${settings.whatsappNumber}
✈️ تلگرام: ${settings.telegramUrl} (${settings.telegramHandle})
📧 ایمیل: ${settings.email}`;
}

/**
 * Formats an exact fallback message for non-Persian languages using rootTemplateEn
 */
export function buildExactRootMessageEnFallback(recipientName?: string | null): string {
  const settings = getOutreachSettings();
  const cleanName = (recipientName || "").trim();
  const greeting = cleanName ? `Hello ${cleanName}!` : "Hello!";

  let baseBody = (settings.rootTemplateEn || DEFAULT_OUTREACH_SETTINGS.rootTemplateEn).trim();
  if (/^(?:Hello|Hi)[!,\s]*/i.test(baseBody)) {
    baseBody = baseBody.replace(/^(?:Hello|Hi)[!,\s]*/, `${greeting} `);
  } else {
    baseBody = `${greeting}\n\n${baseBody}`;
  }

  return `${baseBody}

💬 WhatsApp: ${settings.whatsappNumber}
✈️ Telegram: ${settings.telegramUrl} (${settings.telegramHandle})
📧 Email: ${settings.email}`;
}

/**
 * Builds strict translation-only prompts so the LLM outputs ONLY the exact root text
 * translated into the target language with the recipient's name in the opening greeting.
 */
export function buildExactTranslationPrompts(
  recipientName: string,
  targetLangName: string,
  targetLangCode: string
): { systemPrompt: string; userPrompt: string } {
  const settings = getOutreachSettings();
  const cleanName = (recipientName || "").trim() || "Friend";

  const systemPrompt = `You are a precise, faithful translator for UrumSima Team.
Your ONLY job is to translate the exact root message below into fluent, natural ${targetLangName} (language code: ${targetLangCode}).

STRICT RULES (100% MANDATORY):
1. Translate the root message faithfully and accurately into ${targetLangName}. Keep the exact same meaning, structure, and length.
2. ONLY personalize the very first greeting with the recipient's name: "${cleanName}" (for example: "Hello ${cleanName}!", "Hallo ${cleanName}!", "Merhaba ${cleanName}!", "مرحباً ${cleanName}!", etc. in ${targetLangName}).
3. DO NOT add any extra paragraphs, DO NOT mention Instagram, websites, audits, or anything that is not in the root message.
4. End strictly with these exact contact details (translated labels in ${targetLangName}):
💬 WhatsApp: ${settings.whatsappNumber}
✈️ Telegram: ${settings.telegramUrl} (${settings.telegramHandle})
📧 Email: ${settings.email}
5. Do NOT include any other URLs or domains.

OUTPUT FORMAT: Return STRICT JSON:
{
  "subject": "Short subject line in ${targetLangName} for ${cleanName}",
  "body": "The exact translated message with the personalized greeting and contact details"
}`;

  const userPrompt = `Recipient Name: ${cleanName}
Target Language: ${targetLangName} (${targetLangCode})

Exact Root Message to translate:
"""
${settings.rootTemplateFa}
"""`;

  return { systemPrompt, userPrompt };
}
