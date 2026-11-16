import { NotificationChannelAdapter, NotificationMessage, NotificationSendResult } from "./types";
import logger from "@/lib/logger";

export class TelegramNotificationAdapter implements NotificationChannelAdapter {
  channel = "TELEGRAM" as const;

  isEnabled(): boolean {
    return (
      process.env.TELEGRAM_NOTIFICATIONS_ENABLED === "true" &&
      !!process.env.TELEGRAM_BOT_TOKEN &&
      !!process.env.TELEGRAM_CHAT_ID
    );
  }

  async sendOpportunityAlert(message: NotificationMessage): Promise<NotificationSendResult> {
    if (!this.isEnabled()) {
      return { success: false, error: "Telegram notifications disabled or missing credentials" };
    }

    const token = process.env.TELEGRAM_BOT_TOKEN!;
    const chatId = process.env.TELEGRAM_CHAT_ID!;

    const text = `🚀 فرصت پروژه جدید پیدا شد

عنوان:
${message.titleFa}

عنوان اصلی:
${message.originalTitle}

کشور:
${message.country}

شهر:
${message.city || "نامشخص"}

بودجه:
${message.budget || "نامشخص"}

منبع:
${message.sourceName}

زمان انتشار:
${message.publishedTimeStr}

زمان کشف:
${message.discoveredTimeStr}

امتیاز تناسب:
${message.score}/100

${message.hasDirectContact ? `اطلاعات تماس مستقیم:
روش: ${message.primaryContactMethod || "مستقیم"}
مقدار: ${message.primaryContactValue || "مشاهده در آگهی"}
` : "نوع ارتباط: پلتفرم واسطه\n"}
خلاصه:
${message.summaryFa}

خدمات موردنیاز:
${message.servicesRequired.join("، ")}

لینک آگهی:
${message.originalUrl}`;

    try {
      const url = `https://api.telegram.org/bot${token}/sendMessage`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          disable_web_page_preview: false,
        }),
        signal: AbortSignal.timeout(8000),
      });

      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.description || `HTTP ${res.status}`);
      }

      return {
        success: true,
        messageId: String(json.result?.message_id),
      };
    } catch (err: any) {
      logger.error(`[TelegramAdapter] Send failed: ${err.message}`);
      return {
        success: false,
        error: err.message,
      };
    }
  }

  async sendDailyReportAlert(report: {
    reportDate: string;
    totalCount: number;
    highPriorityCount: number;
    worthReviewingCount: number;
    otherCount: number;
    sourcesChecked: number;
    sourcesFailed: number;
    csvFilePath?: string;
    downloadUrl?: string;
  }): Promise<NotificationSendResult> {
    if (!this.isEnabled()) {
      return { success: false, error: "Telegram disabled" };
    }

    const token = process.env.TELEGRAM_BOT_TOKEN!;
    const chatId = process.env.TELEGRAM_CHAT_ID!;

    const text = `📊 گزارش روزانه فرصت‌های پروژه آماده شد

تاریخ:
${report.reportDate}

تعداد فرصت‌های جدید:
${report.totalCount}

اولویت بالا:
${report.highPriorityCount}

فرصت‌های قابل بررسی:
${report.worthReviewingCount}

سایر فرصت‌های مرتبط:
${report.otherCount}

منابع بررسی‌شده:
${report.sourcesChecked}

منابع ناموفق:
${report.sourcesFailed}

فایل CSV:
${report.downloadUrl || report.csvFilePath || "در سرور ذخیره شد"}`;

    try {
      const url = `https://api.telegram.org/bot${token}/sendMessage`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text,
        }),
        signal: AbortSignal.timeout(8000),
      });

      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.description || `HTTP ${res.status}`);
      }

      return {
        success: true,
        messageId: String(json.result?.message_id),
      };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }
}

