import { NotificationChannelAdapter, NotificationMessage, NotificationSendResult } from "./types";

export class MockNotificationAdapter implements NotificationChannelAdapter {
  channel: "TELEGRAM" | "EMAIL";
  enabled = true;
  sentAlerts: NotificationMessage[] = [];
  sentReports: any[] = [];
  shouldFail = false;
  failureMessage = "Simulated delivery failure";

  constructor(channel: "TELEGRAM" | "EMAIL" = "TELEGRAM") {
    this.channel = channel;
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  async sendOpportunityAlert(message: NotificationMessage): Promise<NotificationSendResult> {
    if (!this.enabled) {
      return { success: false, error: "Mock adapter disabled" };
    }
    if (this.shouldFail) {
      return { success: false, error: this.failureMessage };
    }
    this.sentAlerts.push(message);
    return {
      success: true,
      messageId: `mock-msg-${this.sentAlerts.length}`,
    };
  }

  async sendDailyReportAlert(report: any): Promise<NotificationSendResult> {
    if (!this.enabled) {
      return { success: false, error: "Mock adapter disabled" };
    }
    if (this.shouldFail) {
      return { success: false, error: this.failureMessage };
    }
    this.sentReports.push(report);
    return {
      success: true,
      messageId: `mock-rep-${this.sentReports.length}`,
    };
  }

  clear() {
    this.sentAlerts = [];
    this.sentReports = [];
  }
}

