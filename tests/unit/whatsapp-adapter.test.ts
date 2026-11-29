import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { WhatsAppNotificationAdapter } from "@/modules/project-discovery/notifications/whatsapp.adapter";
import { NotificationMessage } from "@/modules/project-discovery/notifications/types";
import { whatsappClient } from "@/modules/project-discovery/notifications/whatsapp-client";

describe("WhatsApp Notification Adapter (Local Multi-Device / Baileys QR)", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  it("checks isEnabled correctly based on environment variables", () => {
    const adapter = new WhatsAppNotificationAdapter();
    expect(adapter.isEnabled()).toBe(false);

    process.env.WHATSAPP_ENABLED = "true";
    process.env.WHATSAPP_RECIPIENT_PHONE = "+989123456789";

    expect(adapter.isEnabled()).toBe(true);
  });

  it("returns error gracefully if disabled", async () => {
    process.env.WHATSAPP_ENABLED = "false";
    const adapter = new WhatsAppNotificationAdapter();

    const sampleMsg: NotificationMessage = {
      opportunityId: "opp-123",
      titleFa: "طراحی وبسایت فروشگاهی",
      originalTitle: "E-Commerce Website Redesign",
      country: "آلمان",
      budget: "1500 EUR",
      sourceName: "Freelancer.com",
      publishedTimeStr: "14:30",
      discoveredTimeStr: "15:00",
      score: 85,
      summaryFa: "نیازمند ریدیزاین کامل سایت با نکست جی اس",
      servicesRequired: ["Next.js", "React", "Tailwind"],
      originalUrl: "https://freelancer.com/projects/123",
    };

    const result = await adapter.sendOpportunityAlert(sampleMsg);
    expect(result.success).toBe(false);
    expect(result.error).toContain("disabled");
  });

  it("formats and dispatches instant opportunity alert via whatsappClient", async () => {
    process.env.WHATSAPP_ENABLED = "true";
    process.env.WHATSAPP_RECIPIENT_PHONE = "+98 (912) 345-6789";

    const sendSpy = vi.spyOn(whatsappClient, "sendTextMessage").mockResolvedValue({
      success: true,
      messageId: "msg_test_12345",
    });

    const adapter = new WhatsAppNotificationAdapter();
    const sampleMsg: NotificationMessage = {
      opportunityId: "opp-123",
      titleFa: "طراحی وبسایت فروشگاهی",
      originalTitle: "E-Commerce Website Redesign",
      country: "آلمان",
      budget: "1500 EUR",
      sourceName: "WeWorkRemotely",
      publishedTimeStr: "14:30",
      discoveredTimeStr: "15:00",
      score: 85,
      summaryFa: "نیازمند ریدیزاین کامل سایت با نکست جی اس",
      servicesRequired: ["Next.js", "React"],
      originalUrl: "https://weworkremotely.com/projects/123",
      hasDirectContact: true,
      primaryContactMethod: "EMAIL",
      primaryContactValue: "client@shop.de",
      primaryContactVerificationStatus: "EXTRACTED_PUBLIC",
    };

    const res = await adapter.sendOpportunityAlert(sampleMsg);
    expect(res.success).toBe(true);
    expect(res.messageId).toBe("msg_test_12345");

    expect(sendSpy).toHaveBeenCalledTimes(1);
    const [toPhone, textBody] = sendSpy.mock.calls[0];
    expect(toPhone).toBe("989123456789");
    expect(textBody).toContain("فرصت طلایی با ارتباط مستقیم کارفرما");
    expect(textBody).toContain("طراحی وبسایت فروشگاهی");
    expect(textBody).toContain("اطلاعات تماس مستقیم");
    expect(textBody).toContain("client@shop.de");
  });

  it("skips opportunities from freelancer.com or fiverr", async () => {
    process.env.WHATSAPP_ENABLED = "true";
    process.env.WHATSAPP_RECIPIENT_PHONE = "989123456789";

    const sendSpy = vi.spyOn(whatsappClient, "sendTextMessage");
    const adapter = new WhatsAppNotificationAdapter();

    const freelancerMsg: NotificationMessage = {
      opportunityId: "opp-fl",
      titleFa: "پروژه در فریلنسر",
      originalTitle: "Freelancer.com Project",
      country: "آمریکا",
      budget: "500 USD",
      sourceName: "freelancer-projects",
      publishedTimeStr: "10:00",
      discoveredTimeStr: "10:05",
      score: 80,
      summaryFa: "خلاصه پروژه در پلتفرم فریلنسر",
      servicesRequired: ["WordPress"],
      originalUrl: "https://www.freelancer.com/projects/wordpress/123",
    };

    const flRes = await adapter.sendOpportunityAlert(freelancerMsg);
    expect(flRes.success).toBe(false);
    expect(flRes.error).toBe("EXCLUDED_SOURCE_FREELANCER_FIVERR");
    expect(sendSpy).not.toHaveBeenCalled();

    const fiverrMsg: NotificationMessage = {
      opportunityId: "opp-fv",
      titleFa: "پروژه در فایور",
      originalTitle: "Fiverr Gig Request",
      country: "انگلستان",
      budget: "300 GBP",
      sourceName: "social-web-radar",
      publishedTimeStr: "11:00",
      discoveredTimeStr: "11:05",
      score: 75,
      summaryFa: "درخواست کار در فایور",
      servicesRequired: ["Shopify"],
      originalUrl: "https://www.fiverr.com/buyer-requests/456",
    };

    const fvRes = await adapter.sendOpportunityAlert(fiverrMsg);
    expect(fvRes.success).toBe(false);
    expect(fvRes.error).toBe("EXCLUDED_SOURCE_FREELANCER_FIVERR");
    expect(sendSpy).not.toHaveBeenCalled();
  });
});
