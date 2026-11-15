/**
 * Timezone-aware calculation for Daily Reports in Asia/Tehran
 */

export interface ReportWindow {
  reportDateStr: string; // YYYY-MM-DD in Asia/Tehran
  windowStart: Date;     // 00:00:00.000 Asia/Tehran
  windowEnd: Date;       // 18:00:00.000 Asia/Tehran
}

/**
 * Calculates the exact 00:00 to 18:00 Asia/Tehran window for a given date (or today).
 * Asia/Tehran is standard UTC+3:30 (Iran abolished DST permanently in 2022).
 */
export function calculateTehranReportWindow(targetDate: Date = new Date()): ReportWindow {
  // Format target date in Asia/Tehran timezone to get YYYY, MM, DD
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  const parts = formatter.formatToParts(targetDate);
  const year = parts.find((p) => p.type === "year")?.value || "2026";
  const month = parts.find((p) => p.type === "month")?.value || "11";
  const day = parts.find((p) => p.type === "day")?.value || "15";

  const reportDateStr = `${year}-${month}-${day}`;

  // 00:00:00 Asia/Tehran = previous day 20:30:00 UTC (since Tehran is UTC+3:30)
  // Construct ISO string with +03:30 offset
  const windowStart = new Date(`${year}-${month}-${day}T00:00:00.000+03:30`);
  const windowEnd = new Date(`${year}-${month}-${day}T18:00:00.000+03:30`);

  return {
    reportDateStr,
    windowStart,
    windowEnd,
  };
}

/**
 * Checks if a given timestamp falls strictly within the [windowStart, windowEnd] boundary.
 */
export function isWithinReportWindow(timestamp: Date, window: ReportWindow): boolean {
  const time = timestamp.getTime();
  return time >= window.windowStart.getTime() && time <= window.windowEnd.getTime();
}

