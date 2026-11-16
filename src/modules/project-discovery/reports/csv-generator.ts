/**
 * Professional CSV Export Generator for Daily Opportunity Reports
 * Complies with RFC 4180, Excel UTF-8 BOM, and formula-injection defenses.
 */

export const PERSIAN_REPORT_HEADERS = [
  "شناسه فرصت",
  "عنوان فارسی",
  "عنوان اصلی",
  "توضیحات اصلی",
  "خلاصه فارسی",
  "کشور",
  "شهر",
  "زبان اصلی",
  "نوع فرصت",
  "خدمات موردنیاز",
  "فناوری‌های موردنیاز",
  "نام شرکت یا کارفرما",
  "نام آگهی‌دهنده در صورت عمومی بودن",
  "منبع اصلی",
  "دسته منبع",
  "لینک مستقیم آگهی",
  "لینک ثبت پیشنهاد",
  "تاریخ انتشار",
  "ساعت انتشار",
  "زمان اولین کشف",
  "آخرین زمان مشاهده",
  "بودجه",
  "واحد پول",
  "مهلت پروژه",
  "فوریت",
  "Direct Contact (ارتباط مستقیم)",
  "Contact Method (روش ارتباط)",
  "Contact Value (اطلاعات تماس)",
  "Contact Source URL (URL منبع تماس)",
  "Contact Verification Status (وضعیت اعتبارسنجی)",
  "وضعیت آگهی",
  "امتیاز تناسب",
  "امتیاز اطمینان",
  "دلیل امتیازدهی",
  "وضعیت بررسی",
  "منابع مرتبط",
] as const;

export interface OpportunityReportRowData {
  id: string;
  titleFa?: string | null;
  originalTitle: string;
  originalDescription?: string | null;
  summaryFa?: string | null;
  country?: string | null;
  city?: string | null;
  originalLanguage?: string | null;
  opportunityType?: string | null;
  serviceCategories?: string[] | null;
  technologies?: string[] | null;
  clientCompanyName?: string | null;
  clientAuthorName?: string | null;
  primarySource: string;
  sourceCategory?: string | null;
  originalUrl: string;
  proposalUrl?: string | null;
  publishedAt?: Date | null;
  firstDiscoveredAt: Date;
  lastSeenAt: Date;
  budgetRaw?: string | null;
  budgetCurrency?: string | null;
  deadline?: Date | null;
  urgency?: string | null;
  hasDirectContact?: boolean | null;
  contactMethod?: string | null;
  contactValue?: string | null;
  contactSourceUrl?: string | null;
  contactVerificationStatus?: string | null;
  publicContact?: string | null;
  listingStatus?: string | null;
  scoreOverall?: number | null;
  scoreConfidence?: number | null;
  scoreExplanation?: string | null;
  reviewStatus?: string | null;
  relatedSources?: string[] | null;
}

export class OpportunityReportCsvGenerator {
  /**
   * Escape and sanitize a single cell against formula injection and RFC 4180 delimiter collisions
   */
  escapeCell(value: unknown): string {
    if (value === null || value === undefined || value === "") {
      return '"نامشخص"';
    }

    let str = String(value);

    // Defense against spreadsheet formula injection (Excel / Google Sheets)
    // Characters: '=', '+', '-', '@', tab, carriage return at start of string
    if (/^[=+\-@\t\r]/.test(str)) {
      str = `'${str}`;
    }

    // Double-up inner quotes
    const escaped = str.replace(/"/g, '""');
    return `"${escaped}"`;
  }

  /**
   * Generates a fully formatted CSV string with UTF-8 BOM
   */
  generateCsv(rows: OpportunityReportRowData[]): string {
    const BOM = "\uFEFF";
    const headerLine = PERSIAN_REPORT_HEADERS.map((h) => this.escapeCell(h)).join(",");

    const lines = rows.map((row) => {
      const pubDate = row.publishedAt ? new Date(row.publishedAt) : null;
      const pubDateStr = pubDate ? pubDate.toISOString().split("T")[0] : "نامشخص";
      const pubTimeStr = pubDate ? pubDate.toISOString().split("T")[1]?.slice(0, 5) : "نامشخص";

      const cells = [
        this.escapeCell(row.id),
        this.escapeCell(row.titleFa || row.originalTitle),
        this.escapeCell(row.originalTitle),
        this.escapeCell(row.originalDescription || "نامشخص"),
        this.escapeCell(row.summaryFa || "نامشخص"),
        this.escapeCell(row.country || "بین‌المللی"),
        this.escapeCell(row.city || "نامشخص"),
        this.escapeCell(row.originalLanguage || "نامشخص"),
        this.escapeCell(row.opportunityType || "پروژه نرم‌افزاری"),
        this.escapeCell(row.serviceCategories && row.serviceCategories.length > 0 ? row.serviceCategories.join("، ") : "نامشخص"),
        this.escapeCell(row.technologies && row.technologies.length > 0 ? row.technologies.join("، ") : "نامشخص"),
        this.escapeCell(row.clientCompanyName || "نامشخص"),
        this.escapeCell(row.clientAuthorName || "نامشخص"),
        this.escapeCell(row.primarySource),
        this.escapeCell(row.sourceCategory || "نامشخص"),
        this.escapeCell(row.originalUrl),
        this.escapeCell(row.proposalUrl || row.originalUrl),
        this.escapeCell(pubDateStr),
        this.escapeCell(pubTimeStr),
        this.escapeCell(row.firstDiscoveredAt.toISOString()),
        this.escapeCell(row.lastSeenAt.toISOString()),
        this.escapeCell(row.budgetRaw || "نامشخص"),
        this.escapeCell(row.budgetCurrency || "EUR"),
        this.escapeCell(row.deadline ? row.deadline.toISOString().split("T")[0] : "نامشخص"),
        this.escapeCell(row.urgency || "عادی"),
        this.escapeCell(row.hasDirectContact ? "بله (Yes)" : "خیر (No)"),
        this.escapeCell(row.contactMethod || "ندارد (None)"),
        this.escapeCell(row.contactValue || "ندارد (None)"),
        this.escapeCell(row.contactSourceUrl || "ندارد (None)"),
        this.escapeCell(row.contactVerificationStatus || (row.hasDirectContact ? "EXTRACTED_PUBLIC" : "UNVERIFIED")),
        this.escapeCell(row.listingStatus || "باز"),
        this.escapeCell(row.scoreOverall !== null && row.scoreOverall !== undefined ? `${row.scoreOverall}/100` : "نامشخص"),
        this.escapeCell(row.scoreConfidence !== null && row.scoreConfidence !== undefined ? `${Math.round(row.scoreConfidence * 100)}%` : "نامشخص"),
        this.escapeCell(row.scoreExplanation || "نامشخص"),
        this.escapeCell(row.reviewStatus || "جدید"),
        this.escapeCell(row.relatedSources && row.relatedSources.length > 0 ? row.relatedSources.join("، ") : "ندارد"),
      ];

      return cells.join(",");
    });

    return BOM + [headerLine, ...lines].join("\r\n");
  }
}

export const opportunityReportCsvGenerator = new OpportunityReportCsvGenerator();
export default opportunityReportCsvGenerator;

