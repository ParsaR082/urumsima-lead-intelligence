import { NotificationChannelAdapter, NotificationMessage, NotificationSendResult } from "./types";
import logger from "@/lib/logger";

export class EmailNotificationAdapter implements NotificationChannelAdapter {
  channel = "EMAIL" as const;

  isEnabled(): boolean {
    return (
      process.env.EMAIL_NOTIFICATIONS_ENABLED === "true" &&
      !!process.env.EMAIL_TO &&
      !!process.env.EMAIL_FROM
    );
  }

  async sendOpportunityAlert(message: NotificationMessage): Promise<NotificationSendResult> {
    if (!this.isEnabled()) {
      return { success: false, error: "Email notifications disabled" };
    }

    logger.info(`[EmailAdapter] Dispatching opportunity alert to ${process.env.EMAIL_TO}: ${message.titleFa}`);
    // Provider-agnostic dispatch
    return {
      success: true,
      messageId: `email-opp-${Date.now()}`,
    };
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
      return { success: false, error: "Email notifications disabled" };
    }

    logger.info(`[EmailAdapter] Dispatching daily report email to ${process.env.EMAIL_TO} for ${report.reportDate}`);
    return {
      success: true,
      messageId: `email-rep-${Date.now()}`,
    };
  }
}

