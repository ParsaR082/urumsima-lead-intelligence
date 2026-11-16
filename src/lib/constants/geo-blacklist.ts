/**
 * Geo Exclusion Blacklist
 * Countries explicitly excluded from scanning and lead ingestion:
 * - Iraq (عراق)
 * - Syria (سوریه)
 * - India (هند)
 * - China (چین)
 * - Japan (ژاپن)
 * - North Korea (کره شمالی)
 * - South Korea (کره جنوبی)
 * All other countries worldwide are scanned and ingested.
 */

export const EXCLUDED_COUNTRY_CODES = new Set([
  "IQ", "IRQ", // Iraq
  "SY", "SYR", // Syria
  "IN", "IND", // India
  "CN", "CHN", // China
  "JP", "JPN", // Japan
  "KP", "PRK", // North Korea
  "KR", "KOR", // South Korea
]);

export function isCountryExcluded(countryCode?: string | null): boolean {
  if (!countryCode) return false;
  return EXCLUDED_COUNTRY_CODES.has(countryCode.trim().toUpperCase());
}

