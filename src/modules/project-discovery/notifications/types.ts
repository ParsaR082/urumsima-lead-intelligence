export interface NotificationMessage {
  opportunityId: string;
  titleFa: string;
  originalTitle: string;
  country: string;
  city?: string;
  budget?: string;
  sourceName: string;
  publishedTimeStr: string;
  discoveredTimeStr: string;
  score: number;
  summaryFa: string;
  servicesRequired: string[];
  originalUrl: string;
  hasDirectContact?: boolean;
  primaryContactMethod?: string;
  primaryContactValue?: string;
  primaryContactUrl?: string;
  primaryContactVerificationStatus?: string;
  aiProposalText?: string;
  aiProposalSubject?: string;
  outreachChannel?: string;
  outreachStatus?: string;
}

export interface NotificationSendResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

export interface NotificationChannelAdapter {
  channel: "TELEGRAM" | "EMAIL" | "WHATSAPP";
  isEnabled(): boolean;
  sendOpportunityAlert(message: NotificationMessage): Promise<NotificationSendResult>;
  sendDailyReportAlert(report: {
    reportDate: string;
    totalCount: number;
    highPriorityCount: number;
    worthReviewingCount: number;
    otherCount: number;
    sourcesChecked: number;
    sourcesFailed: number;
    csvFilePath?: string;
    downloadUrl?: string;
  }): Promise<NotificationSendResult>;
}

