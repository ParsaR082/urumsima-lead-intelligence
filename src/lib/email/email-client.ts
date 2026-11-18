import nodemailer, { type Transporter } from "nodemailer";
import logger from "@/lib/logger";

export interface SendEmailOptions {
  to: string;
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
}

export interface EmailSendResult {
  success: boolean;
  messageId?: string;
  provider: "SMTP" | "RESEND" | "DRY_RUN";
  error?: string;
}

export class EmailClient {
  private transporter: Transporter | null = null;
  private isInitialized = false;

  private initTransporter(): void {
    if (this.isInitialized) return;
    this.isInitialized = true;

    const host = process.env.SMTP_HOST;
    const port = parseInt(process.env.SMTP_PORT || "587", 10);
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    const secure = process.env.SMTP_SECURE === "true" || port === 465;

    if (host && user && pass) {
      try {
        this.transporter = nodemailer.createTransport({
          host,
          port,
          secure,
          auth: {
            user,
            pass,
          },
          tls: {
            rejectUnauthorized: false, // Compatibility with varied SSL/cPanel configs
          },
        });
        logger.info(`[EmailClient] Initialized SMTP transporter for ${host}:${port} (${user})`);
      } catch (err: any) {
        logger.error(`[EmailClient] Failed to initialize SMTP transporter: ${err.message}`);
        this.transporter = null;
      }
    }
  }

  isConfigured(): boolean {
    const hasSmtp = Boolean(
      process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
    );
    const hasResend = Boolean(process.env.RESEND_API_KEY);
    return hasSmtp || hasResend;
  }

  getProviderInfo(): { provider: "SMTP" | "RESEND" | "NONE"; fromEmail: string } {
    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      return {
        provider: "SMTP",
        fromEmail: process.env.EMAIL_FROM || '"UrumSima Technologies" <urum.sima.team@gmail.com>',
      };
    }
    if (process.env.RESEND_API_KEY) {
      return {
        provider: "RESEND",
        fromEmail: process.env.RESEND_FROM || process.env.EMAIL_FROM || "onboarding@resend.dev",
      };
    }
    return {
      provider: "NONE",
      fromEmail: process.env.EMAIL_FROM || "info@urumsima.com",
    };
  }

  async sendEmail(options: SendEmailOptions): Promise<EmailSendResult> {
    const { to, subject, text, html, replyTo } = options;

    if (!to || !to.includes("@")) {
      return {
        success: false,
        provider: "DRY_RUN",
        error: "آدرس ایمیل گیرنده نامعتبر است.",
      };
    }

    // 1. Try Resend if configured
    if (process.env.RESEND_API_KEY) {
      try {
        const fromEmail = process.env.RESEND_FROM || process.env.EMAIL_FROM || "UrumSima Studio <info@urumsima.com>";
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: fromEmail,
            to: [to],
            subject,
            text,
            html: html || text.replace(/\n/g, "<br>"),
            reply_to: replyTo || process.env.EMAIL_REPLY_TO || fromEmail,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || `Resend API HTTP ${res.status}`);
        }

        logger.info(`[EmailClient] Email dispatched via Resend to ${to} (id: ${data.id})`);
        return {
          success: true,
          messageId: data.id,
          provider: "RESEND",
        };
      } catch (resendErr: any) {
        logger.warn(`[EmailClient] Resend failed: ${resendErr.message}. Trying SMTP fallback...`);
      }
    }

    // 2. Try SMTP
    this.initTransporter();
    if (this.transporter) {
      try {
        const fromEmail =
          process.env.EMAIL_FROM ||
          `"UrumSima Technologies" <${process.env.USER_EMAIL || "urum.sima.team@gmail.com"}>`;

        const replyToEmail = replyTo || process.env.EMAIL_REPLY_TO || process.env.USER_EMAIL || "urum.sima.team@gmail.com";

        const info = await this.transporter.sendMail({
          from: fromEmail,
          to,
          subject,
          text,
          html: html || text.replace(/\n/g, "<br>"),
          replyTo: replyToEmail,
        });

        logger.info(`[EmailClient] Email dispatched via SMTP to ${to} (id: ${info.messageId})`);
        return {
          success: true,
          messageId: info.messageId,
          provider: "SMTP",
        };
      } catch (smtpErr: any) {
        logger.error(`[EmailClient] SMTP dispatch failed to ${to}: ${smtpErr.message}`);
        return {
          success: false,
          provider: "SMTP",
          error: `خطا در ارسال از طریق SMTP: ${smtpErr.message}`,
        };
      }
    }

    // 3. Dry-Run / Unconfigured Mode
    logger.warn(
      `[EmailClient] ⚠️ No SMTP credentials or RESEND_API_KEY configured in .env. Email to ${to} recorded in simulation mode.`
    );
    return {
      success: true,
      provider: "DRY_RUN",
      messageId: `sim-mail-${Date.now()}`,
      error:
        "ایمیل شبیه‌سازی شد: اطلاعات SMTP یا RESEND_API_KEY در فایل .env هنوز وارد نشده است.",
    };
  }

  async verifyConnection(): Promise<{ success: boolean; error?: string }> {
    this.initTransporter();
    if (!this.transporter) {
      if (process.env.RESEND_API_KEY) {
        return { success: true };
      }
      return { success: false, error: "تنظیمات SMTP در فایل .env موجود نیست." };
    }

    try {
      await this.transporter.verify();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }
}

export const emailClient = new EmailClient();
export default emailClient;

