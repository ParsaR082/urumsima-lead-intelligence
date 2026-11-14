export function normalizeDomain(rawUrlOrDomain: string | null | undefined): string | null {
  if (!rawUrlOrDomain || typeof rawUrlOrDomain !== "string") return null;

  let cleaned = rawUrlOrDomain.trim().toLowerCase();
  // Strip protocol
  cleaned = cleaned.replace(/^https?:\/\//i, "");
  // Strip auth credentials
  if (cleaned.includes("@")) {
    cleaned = cleaned.split("@")[1];
  }
  // Strip port and path/query
  cleaned = cleaned.split("/")[0].split("?")[0].split("#")[0].split(":")[0];
  // Strip www. prefix
  cleaned = cleaned.replace(/^www\./i, "");

  // Basic validation that it looks like a domain
  if (!cleaned.includes(".") || cleaned.length < 3) {
    return null;
  }

  return cleaned;
}

export function normalizeUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl || typeof rawUrl !== "string") return null;

  let cleaned = rawUrl.trim();
  if (!cleaned) return null;

  if (!/^https?:\/\//i.test(cleaned)) {
    cleaned = `https://${cleaned}`;
  }

  try {
    const parsed = new URL(cleaned);
    // Lowercase hostname
    parsed.hostname = parsed.hostname.toLowerCase();
    // Remove default ports
    if (parsed.protocol === "http:" && parsed.port === "80") parsed.port = "";
    if (parsed.protocol === "https:" && parsed.port === "443") parsed.port = "";
    // Remove tracking query parameters
    const searchParams = new URLSearchParams(parsed.search);
    const trackingKeys = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "fbclid", "gclid"];
    for (const key of trackingKeys) {
      searchParams.delete(key);
    }
    parsed.search = searchParams.toString() ? `?${searchParams.toString()}` : "";
    return parsed.toString();
  } catch {
    return null;
  }
}

export function normalizePhone(rawPhone: string | null | undefined, defaultCountryCode: string = "DE"): string | null {
  if (!rawPhone || typeof rawPhone !== "string") return null;

  let cleaned = rawPhone.trim();
  // Strip European trunk prefix in international format: e.g. +49 (0) 89
  cleaned = cleaned.replace(/\(\s*0\s*\)/g, "");
  // Replace leading 00 with +
  if (cleaned.startsWith("00")) {
    cleaned = `+${cleaned.slice(2)}`;
  }
  // Keep only digits and leading plus
  const hasPlus = cleaned.startsWith("+");
  const digitsOnly = cleaned.replace(/\D/g, "");

  if (digitsOnly.length < 6) return null;

  if (hasPlus) {
    return `+${digitsOnly}`;
  }

  // Prepend known country dial codes if missing
  const dialCodes: Record<string, string> = {
    DE: "+49",
    AE: "+971",
    FR: "+33",
    IR: "+98",
    GB: "+44",
  };

  const dial = dialCodes[defaultCountryCode.toUpperCase()];
  if (dial && digitsOnly.startsWith("0")) {
    return `${dial}${digitsOnly.slice(1)}`;
  }

  return digitsOnly;
}

export function normalizeBusinessName(rawName: string | null | undefined): string {
  if (!rawName || typeof rawName !== "string") return "";

  return rawName
    .trim()
    .replace(/[\u200B-\u200D\uFEFF]/g, "") // remove zero-width spaces
    .replace(/\s+/g, " ") // collapse multiple spaces
    .toLowerCase();
}

export function normalizeCountryCode(rawCountry: string | null | undefined): string {
  if (!rawCountry || typeof rawCountry !== "string") return "DE";
  const code = rawCountry.trim().toUpperCase();
  if (code === "GERMANY" || code === "DEUTSCHLAND") return "DE";
  if (code === "UAE" || code === "UNITED ARAB EMIRATES" || code === "DUBAI") return "AE";
  if (code === "FRANCE") return "FR";
  if (code === "IRAN") return "IR";
  return code.slice(0, 2);
}
