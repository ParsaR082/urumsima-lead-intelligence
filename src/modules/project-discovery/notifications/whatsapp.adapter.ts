import fs from "node:fs";
import { NotificationChannelAdapter, NotificationMessage, NotificationSendResult } from "./types";
import { whatsappClient } from "./whatsapp-client";
import logger from "@/lib/logger";

export class WhatsAppNotificationAdapter implements NotificationChannelAdapter {
  channel = "WHATSAPP" as const;

  isEnabled(): boolean {
    return (
      process.env.WHATSAPP_ENABLED === "true" &&
      !!process.env.WHATSAPP_RECIPIENT_PHONE
    );
  }

  private cleanPhoneNumber(phone: string): string {
    return phone.replace(/[^0-9]/g, "");
  }

  /**
   * Checks whether the opportunity originates from platforms excluded from WhatsApp (e.g. Freelancer.com, Fiverr)
   */
  private isExcludedPlatform(message: NotificationMessage): boolean {
    const source = (message.sourceName || "").toLowerCase();
    const originalUrl = (message.originalUrl || "").toLowerCase();
    const contactUrl = (message.primaryContactUrl || "").toLowerCase();

    // Direct check for Freelancer and Fiverr
    if (
      source === "freelancer-projects" ||
      source.includes("freelancer") ||
      source.includes("fiverr")
    ) {
      return true;
    }

    if (
      originalUrl.includes("freelancer.com") ||
      originalUrl.includes("fiverr.com") ||
      contactUrl.includes("freelancer.com") ||
      contactUrl.includes("fiverr.com")
    ) {
      return true;
    }

    return false;
  }

  /**
   * Sends an instant real-time notification to WhatsApp when a new project is discovered
   */
  async sendOpportunityAlert(message: NotificationMessage): Promise<NotificationSendResult> {
    if (!this.isEnabled()) {
      if (process.env.WHATSAPP_DEBUG_LOG === "true") {
        logger.info("[WhatsAppAdapter] [SIMULATION - Not configured] Instant Alert:\n" + this.buildAlertText(message));
      }
      return { success: false, error: "WhatsApp notifications disabled or missing WHATSAPP_RECIPIENT_PHONE" };
    }

    // Only skip excluded platforms IF there is NO direct contact!
    // If the opportunity has direct contact (e.g. client email/phone/telegram), ALWAYS send it!
    if (!message.hasDirectContact && this.isExcludedPlatform(message)) {
      logger.info(`[WhatsAppAdapter] Skipping WhatsApp alert for excluded source without direct contact: ${message.sourceName} (${message.originalUrl})`);
      return {
        success: false,
        error: "EXCLUDED_SOURCE_FREELANCER_FIVERR",
      };
    }

    const to = this.cleanPhoneNumber(process.env.WHATSAPP_RECIPIENT_PHONE!);
    const textBody = this.buildAlertText(message);

    try {
      const res = await whatsappClient.sendTextMessage(to, textBody);
      if (!res.success) {
        throw new Error(res.error || "Failed to send WhatsApp message");
      }

      logger.info(`[WhatsAppAdapter] Opportunity alert sent successfully. MessageId: ${res.messageId}`);
      return {
        success: true,
        messageId: res.messageId,
      };
    } catch (err: any) {
      logger.error(`[WhatsAppAdapter] Failed to send opportunity alert: ${err.message}`);
      return {
        success: false,
        error: err.message,
      };
    }
  }

  /**
   * Builds high-clarity Persian WhatsApp message for instant project alerts
   */
  private buildAlertText(message: NotificationMessage): string {
    const skills = message.servicesRequired && message.servicesRequired.length > 0
      ? message.servicesRequired.join("، ")
      : "توسعه وب / موبایل";

    let contactSection = "";
    if (message.hasDirectContact) {
      const methodLabels: Record<string, string> = {
        EMAIL: "ایمیل مستقیم کارفرما 📧",
        WHATSAPP: "واتساپ مستقیم 💬",
        PHONE: "تلفن مستقیم 📞",
        WEBSITE_FORM: "فرم تماس وب‌سایت 🌐",
        SOCIAL_PROFILE: "پروفایل عمومی 🔗",
        TELEGRAM: "تلگرام ✈️",
      };
      const methodText = methodLabels[message.primaryContactMethod || ""] || message.primaryContactMethod || "اطلاعات تماس مستقیم";

      let emailActionLink = "";
      if (message.primaryContactMethod === "EMAIL" && message.primaryContactValue) {
        const encodedSubject = encodeURIComponent(message.aiProposalSubject || `Proposal: ${message.originalTitle}`);
        const encodedBody = encodeURIComponent(message.aiProposalText || "");
        const mailto = `mailto:${message.primaryContactValue}?subject=${encodedSubject}&body=${encodedBody}`;
        emailActionLink = `\n\n📬 *ارسال سریع به کارفرما با یک کلیک (باز شدن جیمیل با متن آماده):*\n${mailto}`;
      }

      const statusText = message.outreachStatus === "SENT_AUTOMATICALLY"
        ? "ایمیل به صورت خودکار به کارفرما ارسال شد ✅"
        : "پیش‌نویس پیشنهاد آماده است 📝";

      contactSection = `\n\n🟢 *اطلاعات تماس مستقیم کارفرما (بدون واسطه):*
- روش ارتباط: ${methodText}
- آدرس/شماره تماس: ${message.primaryContactValue || "مشاهده در منبع"}
- وضعیت ارسال: ${statusText}${message.primaryContactUrl ? `\n- آدرس صفحه آگهی: ${message.primaryContactUrl}` : ""}${emailActionLink}`;
    } else {
      contactSection = `\n\n⚪ *وضعیت ارتباط:* نیازمند ثبت‌نام و چت داخلی در پلتفرم واسطه (${message.sourceName})`;
    }

    const headerTitle = message.hasDirectContact
      ? "🎯 *فرصت طلایی با ارتباط مستقیم کارفرما (موتور B)*"
      : "🚀 *فرصت پروژه جدید کشف شد (موتور B)*";

    let aiProposalSection = "";
    if (message.aiProposalText) {
      aiProposalSection = `\n\n━━━━━━━━━━━━━━━━━━━━\n🤖 *پیشنهاد و پیام اختصاصی هوش مصنوعی (UrumSima AI):*\n${message.aiProposalSubject ? `📌 *موضوع:* ${message.aiProposalSubject}\n\n` : ""}📝 *متن پیام تنظیم‌شده جهت ارسال به کارفرما:*\n${message.aiProposalText}`;
    }

    return `${headerTitle}
━━━━━━━━━━━━━━━━━━━━
📌 *عنوان فارسی:* ${message.titleFa}
📝 *عنوان اصلی:* ${message.originalTitle}

💰 *بودجه:* ${message.budget || "توافقی / نامشخص"}
🌍 *موقعیت:* ${message.country} ${message.city ? `(${message.city})` : ""}
🏢 *منبع:* ${message.sourceName}
⏱ *زمان کشف:* ${message.discoveredTimeStr}
🎯 *امتیاز تناسب:* ${message.score}/100${contactSection}

🛠 *مهارت‌ها و فناوری‌ها:*
${skills}

📋 *خلاصه پروژه:*
${message.summaryFa}

🔗 *لینک مشاهده و اقدام:*
${message.originalUrl}${aiProposalSection}`;
  }

  /**
   * Generates and dispatches daily report summary + attached CSV file to WhatsApp
   */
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
      if (process.env.WHATSAPP_DEBUG_LOG === "true") {
        logger.info("[WhatsAppAdapter] [SIMULATION - Not configured] Daily Report Alert for " + report.reportDate);
      }
      return { success: false, error: "WhatsApp notifications disabled or missing WHATSAPP_RECIPIENT_PHONE" };
    }

    const to = this.cleanPhoneNumber(process.env.WHATSAPP_RECIPIENT_PHONE!);
    const caption = `📊 *گزارش تجمیعی پروژه‌های ۲۴ ساعت گذشته*
📅 *تاریخ:* ${report.reportDate}

📈 *آمار پروژه‌های کشف‌شده:*
• کل پروژه‌های واجد شرایط: *${report.totalCount} پروژه*
• اولویت بالا (High Priority): *${report.highPriorityCount} پروژه*
• مناسب بررسی (Worth Reviewing): *${report.worthReviewingCount} پروژه*
• منابع پایش‌شده: *${report.sourcesChecked} منبع فعال*

📁 فایل کامل اکسل (CSV) تمامی پروژه‌های ۲۴ ساعت گذشته پیوست شد.`;

    try {
      if (report.csvFilePath && fs.existsSync(report.csvFilePath)) {
        const fileName = `Opportunities_${report.reportDate}.csv`;
        const docRes = await whatsappClient.sendDocument(to, report.csvFilePath, fileName, caption);
        if (docRes.success) {
          logger.info(`[WhatsAppAdapter] Daily CSV report document sent successfully. MessageId: ${docRes.messageId}`);
          return { success: true, messageId: docRes.messageId };
        }
        logger.warn(`[WhatsAppAdapter] Failed sending document (${docRes.error}), falling back to text message...`);
      }

      // Fallback: Send text summary with download link
      const fallbackText = `${caption}\n\n🔗 *دانلود آنلاین:* ${process.env.APP_URL || "http://localhost:3000"}${report.downloadUrl || ""}`;
      const textRes = await whatsappClient.sendTextMessage(to, fallbackText);
      if (!textRes.success) {
        throw new Error(textRes.error || "Failed sending fallback report message");
      }

      return {
        success: true,
        messageId: textRes.messageId,
      };
    } catch (err: any) {
      logger.error(`[WhatsAppAdapter] Failed to send daily report: ${err.message}`);
      return {
        success: false,
        error: err.message,
      };
    }
  }
}
