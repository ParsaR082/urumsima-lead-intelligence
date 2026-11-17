import fs from "node:fs";
import path from "node:path";
import prisma from "@/lib/db/prisma";
import { calculateTehranReportWindow } from "@/modules/project-discovery/reports/report-window";
import { whatsappClient } from "@/modules/project-discovery/notifications/whatsapp-client";
import logger from "@/lib/logger";

export interface BusinessReportRow {
  id: string;
  name: string;
  category: string;
  country: string;
  city: string;
  address: string;
  websiteStatus: string;
  websiteUrl: string;
  phone: string;
  whatsapp: string;
  email: string;
  instagram: string;
  facebook: string;
  opportunityScore: string;
  priority: string;
  status: string;
  summary: string;
  discoveredAt: string;
  lastSeenAt: string;
  crmLink: string;
}

export const BUSINESS_REPORT_HEADERS = [
  "شناسه پرونده",
  "نام کسب‌وکار",
  "صنف و حوزه فعالیت",
  "کشور",
  "شهر",
  "آدرس کامل",
  "وضعیت وب‌سایت",
  "آدرس وب‌سایت",
  "شماره تماس مستقیم",
  "شماره واتساپ",
  "ایمیل رسمی",
  "صفحه اینستاگرام",
  "صفحه فیسبوک",
  "امتیاز پتانسیل (از ۱۰۰)",
  "اولویت پیگیری",
  "وضعیت پرونده",
  "تحلیل و یادداشت سیستم",
  "تاریخ و ساعت کشف",
  "آخرین زمان رویت",
  "لینک پرونده در CRM",
] as const;

export class BusinessDailyReportService {
  private baseStorageDir: string;

  constructor(customStorageDir?: string) {
    this.baseStorageDir =
      customStorageDir || path.resolve(process.cwd(), "storage", "business-reports");
  }

  private escapeCell(value: any): string {
    if (value === null || value === undefined) return '""';
    let str = String(value).trim();
    // Neutralize spreadsheet formula injection characters
    if (str.length > 0 && ["=", "+", "-", "@", "\t", "\r"].includes(str.charAt(0))) {
      str = `'${str}`;
    }
    const escaped = str.replace(/"/g, '""');
    return `"${escaped}"`;
  }

  generateCsv(rows: BusinessReportRow[]): string {
    const BOM = "\uFEFF";
    const headerLine = BUSINESS_REPORT_HEADERS.map((h) => this.escapeCell(h)).join(",");

    const lines = rows.map((r) => {
      const cells = [
        this.escapeCell(r.id),
        this.escapeCell(r.name),
        this.escapeCell(r.category),
        this.escapeCell(r.country),
        this.escapeCell(r.city),
        this.escapeCell(r.address),
        this.escapeCell(r.websiteStatus),
        this.escapeCell(r.websiteUrl),
        this.escapeCell(r.phone),
        this.escapeCell(r.whatsapp),
        this.escapeCell(r.email),
        this.escapeCell(r.instagram),
        this.escapeCell(r.facebook),
        this.escapeCell(r.opportunityScore),
        this.escapeCell(r.priority),
        this.escapeCell(r.status),
        this.escapeCell(r.summary),
        this.escapeCell(r.discoveredAt),
        this.escapeCell(r.lastSeenAt),
        this.escapeCell(r.crmLink),
      ];
      return cells.join(",");
    });

    return BOM + [headerLine, ...lines].join("\r\n");
  }

  async generateDailyReport(options?: {
    forceRegenerate?: boolean;
    recipientPhone?: string;
  }): Promise<{
    reportId: string;
    filePath: string;
    recordCount: number;
    notificationSent: boolean;
  }> {
    const window = calculateTehranReportWindow(new Date());
    const reportKey = `${window.reportDateStr}-biz`;

    logger.info(
      `[BusinessDailyReportService] Generating Motor 1 daily report for ${window.reportDateStr} (18:00 Tehran schedule)`
    );

    // 1. Check existing report for today
    const existing = await prisma.dailyReport.findFirst({
      where: { reportDate: reportKey },
      orderBy: { version: "desc" },
    });

    if (existing && existing.status === "COMPLETED" && !options?.forceRegenerate) {
      logger.info(
        `[BusinessDailyReportService] Business report for ${window.reportDateStr} already generated (v${existing.version}).`
      );
      return {
        reportId: existing.id,
        filePath: existing.filePath || "",
        recordCount: existing.recordCount,
        notificationSent: existing.notificationSent,
      };
    }

    const version = existing ? existing.version + 1 : 1;

    // 2. Query all business opportunities
    // We fetch business leads active or discovered in this window, or all active business leads if today's count is small
    let opportunities = await prisma.opportunity.findMany({
      where: {
        type: "BUSINESS_LEAD",
        status: { not: "ARCHIVED" },
        createdAt: {
          gte: window.windowStart,
          lte: window.windowEnd,
        },
      },
      include: {
        businessLead: true,
        contacts: true,
      },
      orderBy: { scoreOverall: "desc" },
    });

    // Fallback: If no leads discovered in the exact 24h window, include all active qualified business leads
    if (opportunities.length === 0) {
      opportunities = await prisma.opportunity.findMany({
        where: {
          type: "BUSINESS_LEAD",
          status: { not: "ARCHIVED" },
        },
        include: {
          businessLead: true,
          contacts: true,
        },
        orderBy: { createdAt: "desc" },
        take: 500,
      });
    }

    // 3. Format rows
    const rows: BusinessReportRow[] = opportunities.map((opp) => {
      const b = opp.businessLead;
      const websiteStatusText = b?.officialWebsiteUrl
        ? "دارای وب‌سایت رسمی"
        : "فاقد وب‌سایت (فرصت ویژه طراحی وب)";

      return {
        id: opp.id,
        name: opp.title,
        category: b?.businessType || b?.industryKey || "عمومی / بازرگانی",
        country: opp.countryName || opp.countryCode || "جهانی",
        city: opp.city || "نامشخص",
        address: opp.address || `${opp.city || ""}, ${opp.countryName || ""}`.trim() || "نامشخص",
        websiteStatus: websiteStatusText,
        websiteUrl: b?.officialWebsiteUrl || "ثبت نشده",
        phone: b?.phone || "ندارد",
        whatsapp: b?.whatsappPhone || "ندارد",
        email: b?.email || "ندارد",
        instagram: b?.instagramUrl || "ندارد",
        facebook: b?.facebookUrl || "ندارد",
        opportunityScore: opp.scoreOverall !== null ? `${opp.scoreOverall}` : "ارزیابی نشده",
        priority: opp.priority === "HIGH" ? "بالا (High)" : opp.priority === "MEDIUM" ? "متوسط (Medium)" : "عادی (Low)",
        status: opp.status,
        summary: opp.summaryFa || opp.summary || b?.websiteStatusExplanation || b?.businessType || "بدون شرح",
        discoveredAt: new Date(opp.createdAt).toLocaleString("fa-IR", { timeZone: "Asia/Tehran" }),
        lastSeenAt: new Date(opp.lastSeenAt).toLocaleString("fa-IR", { timeZone: "Asia/Tehran" }),
        crmLink: `http://localhost:3000/opportunities/${opp.id}`,
      };
    });

    // 4. Generate CSV
    const csvContent = this.generateCsv(rows);

    // 5. Store File Atomically
    const [year, month] = window.reportDateStr.split("-");
    const targetDir = path.join(this.baseStorageDir, year, month);
    fs.mkdirSync(targetDir, { recursive: true });

    const fileName =
      version > 1
        ? `business-leads-${window.reportDateStr}-v${version}.csv`
        : `business-leads-${window.reportDateStr}.csv`;
    const finalPath = path.join(targetDir, fileName);
    const tempPath = path.join(targetDir, `${fileName}.${Date.now()}.tmp`);

    fs.writeFileSync(tempPath, csvContent, "utf8");
    fs.renameSync(tempPath, finalPath);
    const stat = fs.statSync(finalPath);

    // 6. Record in Database
    const reportRecord = await prisma.dailyReport.create({
      data: {
        reportDate: reportKey,
        timezone: "Asia/Tehran",
        windowStart: window.windowStart,
        windowEnd: window.windowEnd,
        status: "COMPLETED",
        recordCount: opportunities.length,
        highPriorityCount: opportunities.filter((o) => (o.scoreOverall ?? 0) >= 70).length,
        worthReviewingCount: opportunities.filter(
          (o) => (o.scoreOverall ?? 0) >= 50 && (o.scoreOverall ?? 0) < 70
        ).length,
        otherCount: opportunities.filter((o) => (o.scoreOverall ?? 0) < 50).length,
        sourcesCheckedCount: 1,
        sourcesFailedCount: 0,
        filePath: finalPath,
        fileSizeBytes: stat.size,
        version,
        generatedAt: new Date(),
      },
    });

    // 7. Send Document via WhatsApp to target phone
    let notificationSent = false;
    const toPhone = options?.recipientPhone || process.env.WHATSAPP_RECIPIENT_PHONE || "989001406844";

    try {
      const caption = `📊 *گزارش روزانه کسب‌وکارهای کشف‌شده (موتور ۱)*
━━━━━━━━━━━━━━━━━━━━
📅 تاریخ گزارش: ${window.reportDateStr} (ساعت ۱۸:۰۰ به وقت تهران)
🏢 کل کسب‌وکارهای شناسایی‌شده: *${opportunities.length} مورد*
⭐ سرنخ‌های با پتانسیل بالا: *${reportRecord.highPriorityCount} مورد*
🌐 فاقد وب‌سایت (فرصت‌های طلایی): *${opportunities.filter((o) => !o.businessLead?.officialWebsiteUrl).length} مورد*

📎 فایل کامل اکسل و CSV تمام کسب‌وکارها به پیوست ارسال شد.
━━━━━━━━━━━━━━━━━━━━`;

      const sendRes = await whatsappClient.sendDocument(toPhone, finalPath, fileName, caption);
      if (sendRes.success) {
        notificationSent = true;
        await prisma.dailyReport.update({
          where: { id: reportRecord.id },
          data: { notificationSent: true },
        });
        logger.info(
          `[BusinessDailyReportService] WhatsApp CSV report delivered to ${toPhone} (MessageId: ${sendRes.messageId})`
        );
      } else {
        logger.warn(
          `[BusinessDailyReportService] WhatsApp report send error: ${sendRes.error}`
        );
      }
    } catch (err: any) {
      logger.error(`[BusinessDailyReportService] WhatsApp send exception: ${err.message}`);
    }

    return {
      reportId: reportRecord.id,
      filePath: finalPath,
      recordCount: opportunities.length,
      notificationSent,
    };
  }
}

export const businessDailyReportService = new BusinessDailyReportService();
export default businessDailyReportService;

