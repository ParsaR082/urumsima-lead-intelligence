import prisma from "@/lib/db/prisma";
import { Prisma } from "@prisma/client";
import logger from "@/lib/logger";
import { whatsappClient } from "@/modules/project-discovery/notifications/whatsapp-client";
import { businessDailyReportService, BusinessReportRow } from "./business-daily-report-service";
import fs from "fs";
import path from "path";

export interface BusinessExportFilters {
  countryCode?: string; // "ALL" or "DE", "CA", "AE", "GB", "US", "TR", "IR", etc.
  city?: string;
  industryKey?: string; // "ALL" or specific industry
  websiteFilter?: "ALL" | "WITHOUT_WEBSITE" | "WITH_WEBSITE";
  contactFilter?:
    | "ALL"
    | "HAS_INSTAGRAM"
    | "HAS_PHONE"
    | "HAS_EMAIL"
    | "HAS_WHATSAPP"
    | "HAS_ANY_DIRECT_CONTACT";
  dateRange?: "ALL" | "TODAY" | "YESTERDAY" | "LAST_7_DAYS" | "LAST_30_DAYS" | "CUSTOM";
  startDate?: string;
  endDate?: string;
  minScore?: number;
  priority?: "ALL" | "HIGH" | "MEDIUM" | "LOW";
  searchTerm?: string;
  limit?: number;
}

export interface ExportPreviewResult {
  totalCount: number;
  withoutWebsiteCount: number;
  hasInstagramCount: number;
  hasPhoneCount: number;
  hasEmailCount: number;
  topCountries: Array<{ code: string; name: string; count: number }>;
  sampleRecords: Array<{
    id: string;
    name: string;
    category: string;
    country: string;
    city: string;
    websiteUrl: string | null;
    hasInstagram: boolean;
    hasPhone: boolean;
    hasEmail: boolean;
    createdAt: string;
  }>;
}

export class BusinessCustomExportService {
  private baseStorageDir: string;

  constructor() {
    this.baseStorageDir = path.join(process.cwd(), "storage", "custom-exports");
    if (!fs.existsSync(this.baseStorageDir)) {
      fs.mkdirSync(this.baseStorageDir, { recursive: true });
    }
  }

  /**
   * Build Prisma where clause matching all user-requested filters
   */
  buildWhereClause(filters: BusinessExportFilters): Prisma.OpportunityWhereInput {
    const where: Prisma.OpportunityWhereInput = {
      type: "BUSINESS_LEAD",
    };

    // 1. Country Filter
    if (filters.countryCode && filters.countryCode !== "ALL") {
      where.countryCode = filters.countryCode.toUpperCase();
    }

    // 2. City Filter
    if (filters.city && filters.city.trim() !== "") {
      where.city = {
        contains: filters.city.trim(),
        mode: "insensitive",
      };
    }

    // 3. Search Term (Title / Address)
    if (filters.searchTerm && filters.searchTerm.trim() !== "") {
      const term = filters.searchTerm.trim();
      where.OR = [
        { title: { contains: term, mode: "insensitive" } },
        { address: { contains: term, mode: "insensitive" } },
        { city: { contains: term, mode: "insensitive" } },
      ];
    }

    // 4. Priority Filter
    if (filters.priority && filters.priority !== "ALL") {
      where.priority = filters.priority as any;
    }

    // 5. Min Score Filter
    if (typeof filters.minScore === "number" && !isNaN(filters.minScore) && filters.minScore > 0) {
      where.scoreOverall = {
        gte: filters.minScore,
      };
    }

    // 6. Date Range Filter
    const now = new Date();
    if (filters.dateRange && filters.dateRange !== "ALL") {
      if (filters.dateRange === "TODAY") {
        // Start of today in Tehran time
        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);
        where.createdAt = { gte: startOfToday };
      } else if (filters.dateRange === "YESTERDAY") {
        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);
        const startOfYesterday = new Date(startOfToday.getTime() - 24 * 3600 * 1000);
        where.createdAt = {
          gte: startOfYesterday,
          lt: startOfToday,
        };
      } else if (filters.dateRange === "LAST_7_DAYS") {
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 3600 * 1000);
        where.createdAt = { gte: sevenDaysAgo };
      } else if (filters.dateRange === "LAST_30_DAYS") {
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 3600 * 1000);
        where.createdAt = { gte: thirtyDaysAgo };
      } else if (filters.dateRange === "CUSTOM" && (filters.startDate || filters.endDate)) {
        const dateCondition: any = {};
        if (filters.startDate) dateCondition.gte = new Date(filters.startDate);
        if (filters.endDate) {
          const end = new Date(filters.endDate);
          end.setHours(23, 59, 59, 999);
          dateCondition.lte = end;
        }
        where.createdAt = dateCondition;
      }
    }

    // 7. BusinessLeadDetails filters (Website, Contacts, Industry)
    const leadConditions: Prisma.BusinessLeadDetailsWhereInput = {};

    // Industry Key
    if (filters.industryKey && filters.industryKey !== "ALL" && filters.industryKey !== "all_industries") {
      leadConditions.OR = [
        { industryKey: filters.industryKey },
        { businessType: { contains: filters.industryKey, mode: "insensitive" } },
      ];
    }

    // Website Filter
    if (filters.websiteFilter === "WITHOUT_WEBSITE") {
      leadConditions.officialWebsiteUrl = null;
    } else if (filters.websiteFilter === "WITH_WEBSITE") {
      leadConditions.officialWebsiteUrl = { not: null };
    }

    // Contact Channel Filters
    if (filters.contactFilter === "HAS_INSTAGRAM") {
      leadConditions.instagramUrl = { not: null };
    } else if (filters.contactFilter === "HAS_PHONE") {
      leadConditions.OR = [{ phone: { not: null } }, { whatsappPhone: { not: null } }];
    } else if (filters.contactFilter === "HAS_EMAIL") {
      leadConditions.email = { not: null };
    } else if (filters.contactFilter === "HAS_WHATSAPP") {
      leadConditions.whatsappPhone = { not: null };
    } else if (filters.contactFilter === "HAS_ANY_DIRECT_CONTACT") {
      leadConditions.OR = [
        { phone: { not: null } },
        { whatsappPhone: { not: null } },
        { email: { not: null } },
        { instagramUrl: { not: null } },
      ];
    }

    if (Object.keys(leadConditions).length > 0) {
      where.businessLead = leadConditions;
    }

    return where;
  }

  /**
   * Preview results matching the filter (returns quick counts and sample items)
   */
  async getPreview(filters: BusinessExportFilters): Promise<ExportPreviewResult> {
    const where = this.buildWhereClause(filters);

    const [
      totalCount,
      withoutWebsiteCount,
      hasInstagramCount,
      hasPhoneCount,
      hasEmailCount,
      samples,
    ] = await Promise.all([
      prisma.opportunity.count({ where }),
      prisma.opportunity.count({
        where: {
          ...where,
          businessLead: {
            ...(where.businessLead as any),
            officialWebsiteUrl: null,
          },
        },
      }),
      prisma.opportunity.count({
        where: {
          ...where,
          businessLead: {
            ...(where.businessLead as any),
            instagramUrl: { not: null },
          },
        },
      }),
      prisma.opportunity.count({
        where: {
          ...where,
          businessLead: {
            ...(where.businessLead as any),
            OR: [{ phone: { not: null } }, { whatsappPhone: { not: null } }],
          },
        },
      }),
      prisma.opportunity.count({
        where: {
          ...where,
          businessLead: {
            ...(where.businessLead as any),
            email: { not: null },
          },
        },
      }),
      prisma.opportunity.findMany({
        where,
        take: 6,
        orderBy: { createdAt: "desc" },
        include: {
          businessLead: true,
        },
      }),
    ]);

    const sampleRecords = samples.map((s) => ({
      id: s.id,
      name: s.title,
      category: s.businessLead?.businessType || s.businessLead?.industryKey || "عمومی",
      country: s.countryName || s.countryCode || "جهانی",
      city: s.city || "نامشخص",
      websiteUrl: s.businessLead?.officialWebsiteUrl || null,
      hasInstagram: Boolean(s.businessLead?.instagramUrl),
      hasPhone: Boolean(s.businessLead?.phone || s.businessLead?.whatsappPhone),
      hasEmail: Boolean(s.businessLead?.email),
      createdAt: new Date(s.createdAt).toLocaleDateString("fa-IR"),
    }));

    return {
      totalCount,
      withoutWebsiteCount,
      hasInstagramCount,
      hasPhoneCount,
      hasEmailCount,
      topCountries: [],
      sampleRecords,
    };
  }

  /**
   * Build CSV file string from filtered records
   */
  async generateFilteredCsv(filters: BusinessExportFilters): Promise<{
    csvContent: string;
    recordCount: number;
    fileName: string;
    filePath: string;
  }> {
    const where = this.buildWhereClause(filters);
    const take = Math.min(filters.limit || 10000, 20000);

    const opportunities = await prisma.opportunity.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take,
      include: {
        businessLead: true,
      },
    });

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

    const csvContent = businessDailyReportService.generateCsv(rows);

    // Build human-readable file name based on filters
    const parts = ["custom-export"];
    if (filters.countryCode && filters.countryCode !== "ALL") parts.push(filters.countryCode.toLowerCase());
    if (filters.websiteFilter === "WITHOUT_WEBSITE") parts.push("nowebsite");
    if (filters.contactFilter === "HAS_INSTAGRAM") parts.push("instagram");
    if (filters.dateRange && filters.dateRange !== "ALL") parts.push(filters.dateRange.toLowerCase());
    parts.push(new Date().toISOString().slice(0, 10));

    const fileName = `${parts.join("-")}.csv`;
    const filePath = path.join(this.baseStorageDir, fileName);

    fs.writeFileSync(filePath, csvContent, "utf8");

    return {
      csvContent,
      recordCount: rows.length,
      fileName,
      filePath,
    };
  }

  /**
   * Send the customized CSV to WhatsApp
   */
  async sendFilteredCsvToWhatsApp(
    filters: BusinessExportFilters,
    recipientPhone = process.env.WHATSAPP_RECIPIENT_PHONE || "989001406844"
  ): Promise<{
    success: boolean;
    recordCount: number;
    fileName: string;
    error?: string;
  }> {
    try {
      const { filePath, fileName, recordCount } = await this.generateFilteredCsv(filters);

      if (recordCount === 0) {
        return {
          success: false,
          recordCount: 0,
          fileName,
          error: "هیچ کسب‌وکاری با فیلترهای انتخابی شما یافت نشد.",
        };
      }

      // Build descriptive caption
      const filterDescriptions: string[] = [];
      if (filters.countryCode && filters.countryCode !== "ALL") {
        filterDescriptions.push(`کشور: ${filters.countryCode}`);
      } else {
        filterDescriptions.push("کشور: همه کشورها");
      }

      if (filters.websiteFilter === "WITHOUT_WEBSITE") {
        filterDescriptions.push("وضعیت: فاقد وب‌سایت");
      } else if (filters.websiteFilter === "WITH_WEBSITE") {
        filterDescriptions.push("وضعیت: دارای وب‌سایت");
      }

      if (filters.contactFilter === "HAS_INSTAGRAM") {
        filterDescriptions.push("کانال: فقط دارای اینستاگرام");
      } else if (filters.contactFilter === "HAS_PHONE") {
        filterDescriptions.push("کانال: فقط دارای تلفن/واتساپ");
      } else if (filters.contactFilter === "HAS_EMAIL") {
        filterDescriptions.push("کانال: فقط دارای ایمیل");
      }

      if (filters.dateRange === "TODAY") {
        filterDescriptions.push("بازه: امروز");
      } else if (filters.dateRange === "YESTERDAY") {
        filterDescriptions.push("بازه: دیروز");
      } else if (filters.dateRange === "LAST_7_DAYS") {
        filterDescriptions.push("بازه: ۷ روز اخیر (از هفته پیش)");
      } else if (filters.dateRange === "LAST_30_DAYS") {
        filterDescriptions.push("بازه: ۳۰ روز اخیر");
      } else {
        filterDescriptions.push("بازه: تمام زمان‌ها");
      }

      const caption = `📁 *خروجی سفارشی کسب‌وکارها (Custom Export)*
━━━━━━━━━━━━━━━━━━━━
📊 تعداد کل رکوردهای منطبق: *${recordCount} کسب‌وکار*
🔍 فیلترهای اعمال‌شده:
• ${filterDescriptions.join("\n• ")}

📎 فایل اکسل/CSV فیلترشده شما به پیوست ارسال شد.
━━━━━━━━━━━━━━━━━━━━`;

      const sendRes = await whatsappClient.sendDocument(recipientPhone, filePath, fileName, caption);

      return {
        success: sendRes.success,
        recordCount,
        fileName,
        error: sendRes.error,
      };
    } catch (err: any) {
      logger.error(`[BusinessCustomExportService] WhatsApp send error: ${err.message}`);
      return {
        success: false,
        recordCount: 0,
        fileName: "",
        error: err.message,
      };
    }
  }
}

export const businessCustomExportService = new BusinessCustomExportService();
export default businessCustomExportService;

