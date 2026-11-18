import prisma from "@/lib/db/prisma";
import { NotificationChannelAdapter, NotificationMessage, NotificationSendResult } from "./types";
import { TelegramNotificationAdapter } from "./telegram.adapter";
import { EmailNotificationAdapter } from "./email.adapter";
import { WhatsAppNotificationAdapter } from "./whatsapp.adapter";
import logger from "@/lib/logger";

export interface NotificationServiceOptions {
  minScoreThreshold?: number;
  notifyAllQualified?: boolean;
}

export class NotificationService {
  private channels: NotificationChannelAdapter[] = [];
  private minScoreThreshold: number;
  private notifyAllQualified: boolean;

  constructor(options: NotificationServiceOptions = {}) {
    this.minScoreThreshold = options.minScoreThreshold ?? (parseInt(process.env.NOTIFICATION_MIN_SCORE || "70", 10));
    this.notifyAllQualified = options.notifyAllQualified ?? (process.env.NOTIFY_ALL_QUALIFIED === "true");

    this.registerChannel(new TelegramNotificationAdapter());
    this.registerChannel(new EmailNotificationAdapter());
    this.registerChannel(new WhatsAppNotificationAdapter());
  }

  registerChannel(channel: NotificationChannelAdapter) {
    this.channels.push(channel);
  }

  setChannels(channels: NotificationChannelAdapter[]) {
    this.channels = channels;
  }

  /**
   * Evaluates an opportunity and immediately dispatches alerts across enabled channels if qualified
   */
  async notifyIfQualified(
    opportunityId: string,
    extraOptions?: {
      aiProposalText?: string;
      aiProposalSubject?: string;
      outreachChannel?: string;
      outreachStatus?: string;
    }
  ): Promise<{ notified: boolean; channelsNotified: string[] }> {
    const opp = await prisma.opportunity.findUnique({
      where: { id: opportunityId },
      include: {
        projectListing: true,
        sources: true,
        contacts: true,
        outreachDrafts: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });

    if (!opp) return { notified: false, channelsNotified: [] };

    const score = opp.scoreOverall ?? 0;
    const isPermanent = opp.type === "EMPLOYMENT_SIGNAL" || opp.projectListing?.isEmploymentSignal;

    const isSelfPromotion =
      opp.projectListing?.intentType === "SELF_PROMOTION" ||
      (Array.isArray(opp.tags) && opp.tags.includes("SELF_PROMOTION"));

    const isArchivedOrDisqualified =
      opp.status === "ARCHIVED" ||
      opp.isDoNotContact ||
      isSelfPromotion ||
      score <= 25;

    // Strict suppression: NEVER notify for archived, self-promotion, or disqualified listings
    if (isArchivedOrDisqualified) {
      logger.info(`[NotificationService] Suppressing notification for disqualified opportunity [${opp.id}]: status=${opp.status}, intent=${opp.projectListing?.intentType}, score=${score}`);
      return { notified: false, channelsNotified: [] };
    }

    if (isPermanent) {
      return { notified: false, channelsNotified: [] };
    }

    const hasDirectContact = Boolean(
      opp.hasDirectContact ||
      opp.projectListing?.hasDirectContact ||
      (opp.primaryContactValue && opp.primaryContactValue.trim() !== "") ||
      (opp.contacts && opp.contacts.length > 0)
      (opp.hasDirectContact || opp.projectListing?.hasDirectContact) &&
      ((opp.primaryContactValue && opp.primaryContactValue.trim() !== "") ||
       (opp.contacts && opp.contacts.length > 0))
    );

    // If opportunity has direct contact, ALWAYS notify immediately!
    // Otherwise filter out permanent employment, archived, or below-threshold opportunities
    // If opportunity has no direct contact, check score threshold
    if (!hasDirectContact) {
      if (isPermanent || opp.status === "ARCHIVED") {
        return { notified: false, channelsNotified: [] };
      }

      if (!this.notifyAllQualified && score < this.minScoreThreshold) {
        return { notified: false, channelsNotified: [] };
      }
    }

    const primaryContact = opp.contacts && opp.contacts.length > 0 ? opp.contacts[0] : null;
    const resolvedContactMethod = opp.primaryContactMethod || primaryContact?.type;
    const resolvedContactValue = opp.primaryContactValue || primaryContact?.value;

    // Build Persian notification payload
    const publishedDate = opp.projectListing?.postedDate || opp.firstSeenAt;
    const discoveredDate = opp.createdAt;

    const timeOptions: Intl.DateTimeFormatOptions = {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Tehran",
    };

    const publishedTimeStr = publishedDate ? new Intl.DateTimeFormat("fa-IR", timeOptions).format(publishedDate) : "نامشخص";
    const discoveredTimeStr = new Intl.DateTimeFormat("fa-IR", timeOptions).format(discoveredDate);

    const budgetStr = opp.projectListing?.budgetMin || opp.projectListing?.budgetMax
      ? `${opp.projectListing.budgetMin || ""} تا ${opp.projectListing.budgetMax || ""} ${opp.projectListing.currency || "EUR"}`.trim()
      : "نامشخص";

    const latestDraft = opp.outreachDrafts?.[0];
    const aiProposalText = extraOptions?.aiProposalText || latestDraft?.body;
    const aiProposalSubject = extraOptions?.aiProposalSubject || latestDraft?.subject;
    const outreachChannel = extraOptions?.outreachChannel || latestDraft?.channel;
    const outreachStatus = extraOptions?.outreachStatus || (latestDraft?.status === "SENT" ? "SENT_AUTOMATICALLY" : "DRAFT_READY");

    const msg: NotificationMessage = {
      opportunityId: opp.id,
      titleFa: opp.titleFa || opp.title,
      originalTitle: opp.title,
      country: opp.countryName || opp.countryCode || "بین‌المللی",
      city: opp.city || undefined,
      budget: budgetStr,
      sourceName: opp.projectListing?.sourcePlatform || "پایش جهانی",
      publishedTimeStr,
      discoveredTimeStr,
      score,
      summaryFa: opp.summaryFa || opp.summary || "بدون شرح",
      servicesRequired: (opp.projectListing?.requiredSkills as string[]) || ["توسعه وب و نرم‌افزار"],
      originalUrl: opp.projectListing?.originalUrl || opp.projectListing?.canonicalUrl || "https://urumsima.local",
      hasDirectContact,
      primaryContactMethod: (resolvedContactMethod as any) || undefined,
      primaryContactValue: resolvedContactValue || undefined,
      primaryContactUrl: opp.primaryContactUrl || undefined,
      primaryContactVerificationStatus: opp.primaryContactVerificationStatus || undefined,
      aiProposalText,
      aiProposalSubject,
      outreachChannel,
      outreachStatus,
    };

    const channelsNotified: string[] = [];

    for (const ch of this.channels) {
      if (!ch.isEnabled()) continue;

      const idempotencyKey = `opp_${opp.id}_${ch.channel}_IMMEDIATE_ALERT`;

      // Check existing notification
      const existing = await prisma.opportunityNotification.findUnique({
        where: { idempotencyKey },
      });

      if (existing && (existing.status === "SENT" || existing.status === "SKIPPED")) {
        continue; // Already successfully delivered or intentionally skipped
      }

      // Check if channel is WhatsApp and platform is excluded (e.g. Freelancer.com, Fiverr)
      if (ch.channel === "WHATSAPP" && this.isWhatsAppExcludedPlatform(opp, msg)) {
        logger.info(`[NotificationService] WhatsApp alert skipped for excluded platform (freelancer.com / fiverr): opp=${opp.id}`);
        await prisma.opportunityNotification.upsert({
          where: { idempotencyKey },
          create: {
            opportunityId: opp.id,
            channel: ch.channel,
            notificationType: "IMMEDIATE_ALERT",
            recipient: process.env.WHATSAPP_RECIPIENT_PHONE || "whatsapp",
            status: "SKIPPED",
            idempotencyKey,
            lastError: "FILTERED_FREELANCER_FIVERR",
            payload: msg as any,
          },
          update: {
            status: "SKIPPED",
            lastError: "FILTERED_FREELANCER_FIVERR",
          },
        });
        continue;
      }

      // Record pending attempt
      const notificationRecord = await prisma.opportunityNotification.upsert({
        where: { idempotencyKey },
        create: {
          opportunityId: opp.id,
          channel: ch.channel,
          notificationType: "IMMEDIATE_ALERT",
          recipient:
            ch.channel === "WHATSAPP"
              ? (process.env.WHATSAPP_RECIPIENT_PHONE || "whatsapp")
              : ch.channel === "TELEGRAM"
              ? (process.env.TELEGRAM_CHAT_ID || "channel")
              : (process.env.EMAIL_TO || "email"),
          status: "PENDING",
          idempotencyKey,
          payload: msg as any,
        },
        update: {
          attemptCount: { increment: 1 },
        },
      });

      try {
        const sendResult = await ch.sendOpportunityAlert(msg);
        if (sendResult.success) {
          await prisma.opportunityNotification.update({
            where: { id: notificationRecord.id },
            data: {
              status: "SENT",
              deliveredAt: new Date(),
              lastError: null,
            },
          });
          channelsNotified.push(ch.channel);
          logger.info(`[NotificationService] Delivered alert for opp ${opp.id} via ${ch.channel}`);
        } else {
          await prisma.opportunityNotification.update({
            where: { id: notificationRecord.id },
            data: {
              status: "FAILED",
              lastError: sendResult.error || "Unknown delivery error",
            },
          });
          logger.warn(`[NotificationService] Delivery failed on ${ch.channel}: ${sendResult.error}`);
        }
      } catch (err: any) {
        await prisma.opportunityNotification.update({
          where: { id: notificationRecord.id },
          data: {
            status: "FAILED",
            lastError: err.message,
          },
        });
        logger.error(`[NotificationService] Exception on ${ch.channel}: ${err.message}`);
      }
    }

    return {
      notified: channelsNotified.length > 0,
      channelsNotified,
    };
  }

  /**
   * Broadcast daily report notification across enabled channels
   */
  async notifyDailyReport(report: {
    reportDate: string;
    totalCount: number;
    highPriorityCount: number;
    worthReviewingCount: number;
    otherCount: number;
    sourcesChecked: number;
    sourcesFailed: number;
    csvFilePath?: string;
    downloadUrl?: string;
  }): Promise<string[]> {
    const channelsNotified: string[] = [];

    for (const ch of this.channels) {
      if (!ch.isEnabled()) continue;
      try {
        const res = await ch.sendDailyReportAlert(report);
        if (res.success) {
          channelsNotified.push(ch.channel);
        }
      } catch (err: any) {
        logger.error(`[NotificationService] Daily report alert failed on ${ch.channel}: ${err.message}`);
      }
    }

    return channelsNotified;
  }

  /**
   * Helper to check if an opportunity originates from platforms excluded from WhatsApp (e.g. Freelancer.com, Fiverr)
   */
  private isWhatsAppExcludedPlatform(opp: any, msg: NotificationMessage): boolean {
    const sourcePlatform = (opp.projectListing?.sourcePlatform || opp.source || "").toLowerCase();
    const originalUrl = (msg.originalUrl || opp.projectListing?.originalUrl || opp.projectListing?.canonicalUrl || "").toLowerCase();
    const contactUrl = (msg.primaryContactUrl || "").toLowerCase();

    if (
      sourcePlatform === "freelancer-projects" ||
      sourcePlatform.includes("freelancer") ||
      sourcePlatform.includes("fiverr")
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
}

export const notificationService = new NotificationService();
export default notificationService;

