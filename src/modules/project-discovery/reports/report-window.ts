/**
 * Timezone-aware calculation for Daily Reports in Asia/Tehran
 */

export interface ReportWindow {
  reportDateStr: string; // YYYY-MM-DD in Asia/Tehran
  windowStart: Date;     // 00:00:00.000 Asia/Tehran
  windowEnd: Date;       // 23:59:59.999 Asia/Tehran (or end of report period)
}

export interface ReportWindowOptions {
  endHour?: number;
  endMinute?: number;
}

/**
 * Calculates the 24-hour Asia/Tehran window for a given date (default 00:00 to 23:59:59.999).
 * Asia/Tehran is standard UTC+3:30 (Iran abolished DST permanently in 2022).
 */
export function calculateTehranReportWindow(targetDate: Date = new Date(), options: ReportWindowOptions = {}): ReportWindow {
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

  const endHour = options.endHour ?? (process.env.DAILY_REPORT_HOUR ? parseInt(process.env.DAILY_REPORT_HOUR, 10) : 23);
  const endMinute = options.endMinute ?? (process.env.DAILY_REPORT_MINUTE ? parseInt(process.env.DAILY_REPORT_MINUTE, 10) : 59);

  const endHourStr = String(endHour).padStart(2, "0");
  const endMinuteStr = String(endMinute).padStart(2, "0");

  // 00:00:00 Asia/Tehran = previous day 20:30:00 UTC (since Tehran is UTC+3:30)
  const windowStart = new Date(`${year}-${month}-${day}T00:00:00.000+03:30`);
  const windowEnd = new Date(`${year}-${month}-${day}T${endHourStr}:${endMinuteStr}:59.999+03:30`);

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

