import { RawDiscoveredListing, NormalizedProjectListing } from "../domain/types";
import logger from "@/lib/logger";

export type ContactMethodType =
  | "EMAIL"
  | "PHONE"
  | "WHATSAPP"
  | "WEBSITE_FORM"
  | "SOCIAL_PROFILE"
  | "TELEGRAM";

export interface ExtractedContact {
  type: ContactMethodType;
  value: string;
  sourceUrl: string;
  sourceProvider: string;
  verificationStatus: "EXTRACTED_PUBLIC" | "SYNTAX_VALID";
  confidence: number;
  metadata?: Record<string, any>;
}

export interface ExtractionResult {
  hasDirectContact: boolean;
  contacts: ExtractedContact[];
  primaryContact?: ExtractedContact;
  directContactScore: number; // 0 to 100
}

const PLATFORM_INTERNAL_EMAIL_DOMAINS = [
  "freelancer.com",
  "upwork.com",
  "fiverr.com",
  "karlancer.com",
  "ponisha.ir",
  "ponisha.com",
  "parscoders.com",
  "anjammidam.com",
  "weworkremotely.com",
  "reddit.com",
  "ycombinator.com",
  "craigslist.org",
  "arbeitnow.com",
  "remotive.com",
  "workingnomads.com",
  "divar.ir",
  "sheypoor.com",
  "sentry.io",
  "example.com",
  "domain.com",
  "yourdomain.com",
  "test.com",
  "theirbusiness.com",
  "yourbusiness.com",
  "companyname.com",
  "clientdomain.com",
  "mybusiness.com",
  "example.org",
  "example.net",
  "subito.it",
  "bark.com",
  "gumtree.com",
  "gumtree.co.uk",
  "kijiji.ca",
  "kleinanzeigen.de",
  "leboncoin.fr",
  "milanuncios.com",
  "google.com",
  "youtube.com",
  "imgix.net",
  "cloudflare.com",
  "github.com",
];

const PLATFORM_DOMAINS = [
  "freelancer.com",
  "upwork.com",
  "fiverr.com",
  "karlancer.com",
  "ponisha.ir",
  "ponisha.com",
  "parscoders.com",
  "anjammidam.com",
  "weworkremotely.com",
  "reddit.com",
  "ycombinator.com",
  "craigslist.org",
  "arbeitnow.com",
  "remotive.com",
  "workingnomads.com",
  "remoteok.com",
  "divar.ir",
  "sheypoor.com",
  "ted.europa.eu",
  "t.me",
  "telegram.me",
];

const EXCLUDED_GENERIC_AND_MEDIA_DOMAINS = [
  "google.com",
  "news.google.com",
  "bing.com",
  "duckduckgo.com",
  "yahoo.com",
  "serper.dev",
  "tavily.com",
  "jina.ai",
  "firecrawl.dev",
  "facebook.com",
  "twitter.com",
  "x.com",
  "instagram.com",
  "linkedin.com",
  "threads.net",
  "bsky.app",
  "mastodon.social",
  "reddit.com",
  "youtube.com",
  "youtu.be",
  "vimeo.com",
  "tiktok.com",
  "wikipedia.org",
  "wikimedia.org",
  "medium.com",
  "forbes.com",
  "github.com",
  "gitlab.com",
  "bitbucket.org",
  "subito.it",
  "bark.com",
  "thumbtack.com",
  "gumtree.com",
  "gumtree.co.uk",
  "kijiji.ca",
  "kleinanzeigen.de",
  "leboncoin.fr",
  "milanuncios.com",
  "imgix.net",
  "cloudflare.com",
  "amazonaws.com",
  "w3.org",
  "schema.org",
  "apple.com",
  "microsoft.com",
  "wordpress.org",
  "wordpress.com",
  "shopify.com",
  "webflow.com",
  "alignable.com",
  "f6s.com",
  "producthunt.com",
  "indiehackers.com",
  "ycombinator.com",
  "habr.com",
  "fl.ru",
  "freelance.ru",
  "kwork.ru",
  "workana.com",
  "mercadolibre.com",
  "segundamano.mx",
  "99freelas.com.br",
  "getninjas.com.br",
  "mostaql.com",
  "khamsat.com",
  "meetup.com",
  "nextdoor.com",
  "t.me",
  "telegram.me",
  "wa.me",
  "api.whatsapp.com",
  "chat.whatsapp.com",
];

const PLATFORM_DISALLOWED_HANDLES = [
  "karlancer_projects",
  "karlancer",
  "ponisha_ir",
  "ponisha",
  "divar",
  "sheypoor",
  "parscoders",
  "anjammidam",
  "freelancer",
  "upwork",
  "fiverr",
  "admin",
  "support",
  "info",
  "channel",
  "bot",
  "joinchat",
];

export class ContactExtractor {
  /**
   * Deterministically extracts verified, public direct contacts from raw and normalized listings.
   * Absolutely NO guessing, hallucinating, or extrapolating.
   */
  extract(raw: RawDiscoveredListing, normalized?: NormalizedProjectListing): ExtractionResult {
    const rawText = `${raw.originalTitle || ""} ${raw.originalDescription || (normalized?.originalDescription || "")}`;
    const textToSearch = this.unescapeHtml(rawText);
    const sourceUrl = raw.canonicalUrl || raw.originalUrl || (normalized?.canonicalUrl || "https://urumsima.local");
    const sourceProvider = raw.sourceKey || (normalized?.sourceKey || "unknown");

    const contacts: ExtractedContact[] = [];
    const seenValues = new Set<string>();

    const addContact = (contact: ExtractedContact) => {
      const normalizedValue = contact.value.trim().toLowerCase();
      if (!seenValues.has(normalizedValue)) {
        seenValues.add(normalizedValue);
        contacts.push(contact);
      }
    };

    // 1. Extract Direct Emails
    this.extractEmails(textToSearch, sourceUrl, sourceProvider).forEach(addContact);

    // 2. Extract WhatsApp links and numbers
    this.extractWhatsApp(textToSearch, sourceUrl, sourceProvider).forEach(addContact);

    // 3. Extract Phone numbers
    this.extractPhoneNumbers(textToSearch, sourceUrl, sourceProvider).forEach(addContact);

    // 4. Extract Direct Website Contact Forms & Client Websites
    this.extractWebsiteForms(textToSearch, sourceUrl, sourceProvider).forEach(addContact);

    // 5. Extract Public Social Profiles (LinkedIn, Twitter/X, GitHub, Telegram, Instagram, Facebook)
    this.extractSocialProfiles(textToSearch, sourceUrl, sourceProvider).forEach(addContact);

    // Calculate Direct Contact Score and Primary Method
    const hasDirectContact = contacts.length > 0;
    const directContactScore = this.calculateDirectContactScore(contacts, raw.sourceKey);
    const primaryContact = this.selectPrimaryContact(contacts);

    return {
      hasDirectContact,
      contacts,
      primaryContact,
      directContactScore,
    };
  }

  private extractEmails(text: string, sourceUrl: string, sourceProvider: string): ExtractedContact[] {
    const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
    const matches = text.match(emailRegex) || [];
    const results: ExtractedContact[] = [];

    for (const match of matches) {
      const email = match.trim().toLowerCase();
      const domain = email.split("@")[1];

      // Exclude platform generic and invalid domains
      if (!domain || PLATFORM_INTERNAL_EMAIL_DOMAINS.some((d) => domain.includes(d))) {
        continue;
      }

      // Exclude image or placeholder names
      if (email.endsWith(".png") || email.endsWith(".jpg") || email.startsWith("noreply") || email.startsWith("donotreply")) {
        continue;
      }

      results.push({
        type: "EMAIL",
        value: email,
        sourceUrl,
        sourceProvider,
        verificationStatus: "EXTRACTED_PUBLIC",
        confidence: 0.95,
      });
    }

    return results;
  }

  private normalizeDigits(str: string): string {
    return str
      .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
      .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));
  }

  private extractWhatsApp(text: string, sourceUrl: string, sourceProvider: string): ExtractedContact[] {
    const results: ExtractedContact[] = [];
    const normalizedText = this.normalizeDigits(text);

    // wa.me links
    const waLinkRegex = /https?:\/\/(wa\.me|api\.whatsapp\.com\/send\?phone=)\/([0-9]{8,16})/gi;
    let match;
    while ((match = waLinkRegex.exec(normalizedText)) !== null) {
      const number = match[2];
      results.push({
        type: "WHATSAPP",
        value: `https://wa.me/${number}`,
        sourceUrl,
        sourceProvider,
        verificationStatus: "EXTRACTED_PUBLIC",
        confidence: 0.95,
      });
    }

    // Persian WhatsApp mentions (واتساپ 0912... or پیام به واتساپ...)
    const waPersianRegex = /(?:واتساپ|واتس‌اپ|whatsapp|wa)[:\s]*(?:به|شماره|ارسال)?[:\s]*((?:09|\+989|00989)\d{9})/gi;
    while ((match = waPersianRegex.exec(normalizedText)) !== null) {
      const rawNum = match[1].trim();
      const intlNum = rawNum.startsWith("09") ? `+98${rawNum.slice(1)}` : rawNum;
      results.push({
        type: "WHATSAPP",
        value: intlNum,
        sourceUrl,
        sourceProvider,
        verificationStatus: "EXTRACTED_PUBLIC",
        confidence: 0.95,
      });
    }

    // Explicit WhatsApp keyword + phone
    const waKeywordRegex = /\b(?:whatsapp|wa|واتساپ|واتس‌اپ)[:\s]+(\+?[0-9\s-]{9,16})\b/gi;
    while ((match = waKeywordRegex.exec(normalizedText)) !== null) {
      const cleanNum = match[1].replace(/[\s-]/g, "");
      if (cleanNum.length >= 8 && cleanNum.length <= 16) {
        results.push({
          type: "WHATSAPP",
          value: cleanNum.startsWith("+") ? cleanNum : `+${cleanNum}`,
          sourceUrl,
          sourceProvider,
          verificationStatus: "EXTRACTED_PUBLIC",
          confidence: 0.90,
        });
      }
    }

    return results;
  }

  private extractPhoneNumbers(text: string, sourceUrl: string, sourceProvider: string): ExtractedContact[] {
    const results: ExtractedContact[] = [];
    const normalizedText = this.normalizeDigits(text);

    // 1. Matches Iranian mobile numbers (0912..., +98912..., etc.)
    const irMobileRegex = /(?:^|[^\d])((?:09|\+989|00989)\d{9})(?:[^\d]|$)/g;
    let match;
    while ((match = irMobileRegex.exec(normalizedText)) !== null) {
      const rawNum = match[1].trim();
      results.push({
        type: "PHONE",
        value: rawNum,
        sourceUrl,
        sourceProvider,
        verificationStatus: "EXTRACTED_PUBLIC",
        confidence: 0.95,
      });
    }

    // 2. Matches numbers with explicit phone indicators or international format
    const phoneRegex = /\b(?:tel|phone|call|تلفن|تماس|mobile|fon)[:\s]*(\+?[0-9]{1,4}[-.\s]?[0-9]{2,4}[-.\s]?[0-9]{3,4}[-.\s]?[0-9]{3,6})\b/gi;
    while ((match = phoneRegex.exec(normalizedText)) !== null) {
      const rawNum = match[1].trim();
      const digitsOnly = rawNum.replace(/[^0-9]/g, "");
      if (digitsOnly.length >= 8 && digitsOnly.length <= 16) {
        results.push({
          type: "PHONE",
          value: rawNum,
          sourceUrl,
          sourceProvider,
          verificationStatus: "EXTRACTED_PUBLIC",
          confidence: 0.85,
        });
      }
    }

    return results;
  }

  private extractWebsiteForms(text: string, sourceUrl: string, sourceProvider: string): ExtractedContact[] {
    const results: ExtractedContact[] = [];

    // Matches URLs with contact/quote/hire/apply paths
    const contactUrlRegex = /\bhttps?:\/\/[A-Za-z0-9.-]+\.[A-Za-z]{2,}(?:\/[^\s"'<>]*)?\b/gi;
    const matches = text.match(contactUrlRegex) || [];

    for (const rawUrl of matches) {
      try {
        const urlObj = new URL(rawUrl);
        const host = urlObj.hostname.toLowerCase();

        // Must not be internal platform domain or generic media/search domain
        if (
          PLATFORM_DOMAINS.some((p) => host.includes(p) || p.includes(host)) ||
          EXCLUDED_GENERIC_AND_MEDIA_DOMAINS.some((d) => host.endsWith(d) || host === d)
        ) {
          continue;
        }

        // Must not point back to project listing itself
        if (rawUrl.toLowerCase() === sourceUrl.toLowerCase()) {
          continue;
        }

        // Exclude employment careers/vacancies/job openings
        if (/(careers|jobs|internships|openings|vacancies|job-board|apply)/i.test(urlObj.pathname)) {
          continue;
        }

        // Must be an explicit client contact/hire/quote/rfp path or form page
        const isContactForm = /(contact|get-in-touch|quote|hire|consultation|rfp|inquiry|touch)/i.test(urlObj.pathname);
        if (!isContactForm) {
          // Exclude root homepages or arbitrary non-contact pages
          continue;
        }

        results.push({
          type: "WEBSITE_FORM",
          value: urlObj.href,
          sourceUrl,
          sourceProvider,
          verificationStatus: "EXTRACTED_PUBLIC",
          confidence: 0.90,
        });
      } catch {
        // Skip invalid URL
      }
    }

    return results;
  }

  private extractSocialProfiles(text: string, sourceUrl: string, sourceProvider: string): ExtractedContact[] {
    const results: ExtractedContact[] = [];

    // Telegram links
    const tgLinkRegex = /https?:\/\/t\.me\/(?:s\/)?([A-Za-z0-9_]{4,32})/gi;
    let match;
    while ((match = tgLinkRegex.exec(text)) !== null) {
      const handle = match[1].toLowerCase();
      if (
        PLATFORM_DISALLOWED_HANDLES.includes(handle) ||
        handle.startsWith("karlancer") ||
        handle.startsWith("ponisha")
      ) {
        continue;
      }
      results.push({
        type: "TELEGRAM",
        value: `https://t.me/${match[1]}`,
        sourceUrl,
        sourceProvider,
        verificationStatus: "EXTRACTED_PUBLIC",
        confidence: 0.90,
      });
    }

    // Telegram handle keyword (e.g. "telegram: @username" or "تلگرام: username")
    const tgKeywordRegex = /\b(?:telegram|تلگرام)[:\s]+@?([A-Za-z0-9_]{4,32})\b/gi;
    while ((match = tgKeywordRegex.exec(text)) !== null) {
      const rawHandle = match[1];
      const handle = rawHandle.toLowerCase();
      if (
        handle !== "https" &&
        handle !== "http" &&
        !PLATFORM_DISALLOWED_HANDLES.includes(handle) &&
        !handle.startsWith("karlancer") &&
        !handle.startsWith("ponisha")
      ) {
        results.push({
          type: "TELEGRAM",
          value: `https://t.me/${rawHandle}`,
          sourceUrl,
          sourceProvider,
          verificationStatus: "EXTRACTED_PUBLIC",
          confidence: 0.85,
        });
      }
    }

    // LinkedIn
    const liRegex = /\bhttps?:\/\/(?:www\.)?linkedin\.com\/(?:in|company)\/([A-Za-z0-9_-]+)\b/gi;
    while ((match = liRegex.exec(text)) !== null) {
      results.push({
        type: "SOCIAL_PROFILE",
        value: match[0],
        sourceUrl,
        sourceProvider,
        verificationStatus: "EXTRACTED_PUBLIC",
        confidence: 0.85,
        metadata: { platform: "LinkedIn" },
      });
    }

    // Twitter / X
    const twRegex = /\bhttps?:\/\/(?:www\.)?(?:twitter|x)\.com\/([A-Za-z0-9_]{1,25})\b/gi;
    while ((match = twRegex.exec(text)) !== null) {
      const user = match[1];
      if (!["home", "search", "explore", "messages"].includes(user.toLowerCase())) {
        results.push({
          type: "SOCIAL_PROFILE",
          value: match[0],
          sourceUrl,
          sourceProvider,
          verificationStatus: "EXTRACTED_PUBLIC",
          confidence: 0.80,
          metadata: { platform: "Twitter/X" },
        });
      }
    }

    // GitHub
    const ghRegex = /\bhttps?:\/\/(?:www\.)?github\.com\/([A-Za-z0-9_-]+)\b/gi;
    while ((match = ghRegex.exec(text)) !== null) {
      const orgOrUser = match[1];
      if (!["about", "pricing", "features", "enterprise"].includes(orgOrUser.toLowerCase())) {
        results.push({
          type: "SOCIAL_PROFILE",
          value: match[0],
          sourceUrl,
          sourceProvider,
          verificationStatus: "EXTRACTED_PUBLIC",
          confidence: 0.80,
          metadata: { platform: "GitHub" },
        });
      }
    }

    // Instagram
    const igRegex = /\bhttps?:\/\/(?:www\.)?instagram\.com\/([A-Za-z0-9_.-]+)\b/gi;
    while ((match = igRegex.exec(text)) !== null) {
      results.push({
        type: "SOCIAL_PROFILE",
        value: match[0],
        sourceUrl,
        sourceProvider,
        verificationStatus: "EXTRACTED_PUBLIC",
        confidence: 0.80,
        metadata: { platform: "Instagram" },
      });
    }

    // VK (VKontakte - Russian & CIS social network)
    const vkRegex = /\bhttps?:\/\/(?:www\.)?vk\.com\/([A-Za-z0-9_.-]+)\b/gi;
    while ((match = vkRegex.exec(text)) !== null) {
      const id = match[1].toLowerCase();
      if (!["feed", "im", "friends", "groups", "video", "photos", "wall"].includes(id)) {
        results.push({
          type: "SOCIAL_PROFILE",
          value: match[0],
          sourceUrl,
          sourceProvider,
          verificationStatus: "EXTRACTED_PUBLIC",
          confidence: 0.85,
          metadata: { platform: "VKontakte" },
        });
      }
    }

    return results;
  }

  /**
   * Calculates a separate 0-100 score for Direct Contact availability
   */
  private calculateDirectContactScore(contacts: ExtractedContact[], sourceKey: string): number {
    if (contacts.length === 0) {
      // Intermediary platforms / Walled gardens with zero direct contact get minimum score
      if (
        sourceKey === "freelancer-projects" ||
        sourceKey === "upwork-feed" ||
        sourceKey === "karlancer-telegram" ||
        sourceKey === "ponisha-telegram"
      ) {
        return 10;
      }
      return 20;
    }

    let maxScore = 50;
    for (const c of contacts) {
      if (c.type === "EMAIL") maxScore = Math.max(maxScore, 100);
      else if (c.type === "WHATSAPP") maxScore = Math.max(maxScore, 100);
      else if (c.type === "PHONE") maxScore = Math.max(maxScore, 95);
      else if (c.type === "WEBSITE_FORM") maxScore = Math.max(maxScore, 85);
      else if (c.type === "TELEGRAM") maxScore = Math.max(maxScore, 80);
      else if (c.type === "SOCIAL_PROFILE") maxScore = Math.max(maxScore, 75);
    }

    return maxScore;
  }

  private unescapeHtml(text: string): string {
    return text
      .replace(/&#x2F;/gi, "/")
      .replace(/&#x27;/gi, "'")
      .replace(/&quot;/gi, '"')
      .replace(/&amp;/gi, "&")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&#39;/gi, "'")
      .replace(/&#47;/gi, "/");
  }

  /**
   * Selects the single best contact method for quick primary outreach
   */
  private selectPrimaryContact(contacts: ExtractedContact[]): ExtractedContact | undefined {
    if (contacts.length === 0) return undefined;

    const priorityOrder: Record<ContactMethodType, number> = {
      EMAIL: 1,
      WHATSAPP: 2,
      PHONE: 3,
      WEBSITE_FORM: 4,
      TELEGRAM: 5,
      SOCIAL_PROFILE: 6,
    };

    return [...contacts].sort((a, b) => priorityOrder[a.type] - priorityOrder[b.type])[0];
  }
}

export const contactExtractor = new ContactExtractor();
export default contactExtractor;
