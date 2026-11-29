import { ImapFlow } from "imapflow";
import { simpleParser, ParsedMail } from "mailparser";
import prisma from "@/lib/db/prisma";
import logger from "@/lib/logger";
import { emailClient } from "@/lib/email/email-client";
import { whatsappClient } from "../project-discovery/notifications/whatsapp-client";
import { detectAutomatedResponse } from "./auto-reply-detector";

/**
 * Detect automated mail delivery failures (NDR / bounce), postmaster notices, and system bots
 */
function isDeliveryFailureOrSystemNotice(
  fromAddr: string,
  fromName: string,
  subject: string,
  textContent: string
): boolean {
  const fAddr = (fromAddr || "").toLowerCase().trim();
  const fName = (fromName || "").toLowerCase().trim();
  const subj = (subject || "").toLowerCase().trim();
  const body = (textContent || "").toLowerCase();

  // 1. Mail Delivery Subsystem / Daemon sender addresses
  if (
    fAddr.includes("mailer-daemon") ||
    fAddr.includes("mail-daemon") ||
    fAddr.includes("postmaster") ||
    fAddr.includes("mdaemon") ||
    fAddr.includes("bounce") ||
    fAddr.includes("noreply") ||
    fAddr.includes("no-reply") ||
    fAddr.includes("donotreply") ||
    fAddr.includes("auto-reply") ||
    fAddr.includes("autoreply") ||
    fAddr.includes("notification") ||
    fAddr.includes("googlecommunityteam") ||
    fAddr.includes("accounts.google.com")
  ) {
    return true;
  }

  // 2. Sender name matches delivery subsystem or system bots
  if (
    fName.includes("mail delivery") ||
    fName.includes("delivery subsystem") ||
    fName.includes("delivery system") ||
    fName.includes("postmaster") ||
    fName.includes("mail administrator") ||
    fName.includes("mailer-daemon") ||
    fName.includes("automated response")
  ) {
    return true;
  }

  // 3. Subject lines indicating delivery failure, non-delivery report (NDR), or bounce
  if (
    subj.includes("delivery status notification") ||
    subj.includes("undelivered mail") ||
    subj.includes("undeliverable") ||
    subj.includes("mail delivery failed") ||
    subj.includes("failure notice") ||
    subj.includes("returned mail") ||
    subj.includes("delivery failure") ||
    subj.includes("message not delivered") ||
    subj.includes("address not found") ||
    subj.includes("could not be delivered") ||
    subj.includes("unzustellbar") ||
    subj.includes("non remis")
  ) {
    return true;
  }

  // 4. Body snippets characteristic of delivery failure reports
  if (
    body.includes("message was not delivered") ||
    body.includes("address couldn't be found") ||
    body.includes("permanent fatal errors") ||
    body.includes("550 5.1.1") ||
    body.includes("550-5.1.1") ||
    body.includes("the response from the remote server was") ||
    body.includes("technical details of permanent failure")
  ) {
    return true;
  }

  return false;
}

export class ImapReplyListener {
  private client: ImapFlow | null = null;
  private isRunning = false;
  private pollTimer: NodeJS.Timeout | null = null;
  private isChecking = false;
  private myEmail = (process.env.SMTP_USER || "prahmani082@gmail.com").toLowerCase();
  private alertEmail = process.env.NOTIFICATION_EMAIL || "prahmani082@gmail.com";
  private alertPhone = process.env.USER_PHONE || "+989339455473";

  private getClient(): ImapFlow {
    if (!this.client) {
      const user = process.env.SMTP_USER || "prahmani082@gmail.com";
      const pass = process.env.SMTP_PASS;

      this.client = new ImapFlow({
        host: process.env.IMAP_HOST || "imap.gmail.com",
        port: parseInt(process.env.IMAP_PORT || "993", 10),
        secure: true,
        auth: { user, pass: pass || "" },
        logger: false,
      });

      this.client.on("error", (err: any) => {
        logger.error(`[ImapReplyListener] Client error: ${err.message}`);
      });
    }
    return this.client;
  }

  /**
   * Load or initialize the last seen UID from AppSetting table
   */
  private async getLastSeenUid(): Promise<number> {
    try {
      const setting = await prisma.appSetting.findUnique({
        where: { key: "imap_last_seen_uid" },
      });
      if (setting && setting.value) {
        const uid = parseInt(setting.value, 10);
        if (!isNaN(uid) && uid > 0) return uid;
      }
    } catch (err: any) {
      logger.warn(`[ImapReplyListener] Could not read appSetting: ${err.message}`);
    }
    return 0;
  }

  /**
   * Save the last seen UID to AppSetting table
   */
  private async saveLastSeenUid(uid: number): Promise<void> {
    try {
      await prisma.appSetting.upsert({
        where: { key: "imap_last_seen_uid" },
        create: {
          key: "imap_last_seen_uid",
          value: uid.toString(),
          description: "Highest IMAP email UID processed by ImapReplyListener",
        },
        update: {
          value: uid.toString(),
        },
      });
    } catch (err: any) {
      logger.warn(`[ImapReplyListener] Failed to save lastSeenUid: ${err.message}`);
    }
  }

  /**
   * Perform a check cycle for incoming client replies
   */
  async checkReplies(): Promise<number> {
    if (this.isChecking) return 0;
    this.isChecking = true;

    let processedCount = 0;
    const client = this.getClient();

    try {
      if (!client.usable) {
        await client.connect();
      }

      const lock = await client.getMailboxLock("INBOX");
      try {
        let lastSeenUid = await this.getLastSeenUid();

        // If this is the very first run ever, initialize lastSeenUid to uidNext - 1
        // so we don't spam notifications for old historical emails
        if (lastSeenUid === 0) {
          const status = await client.status("INBOX", { uidNext: true });
          const uidNext = (status && typeof status === "object" && status.uidNext) ? status.uidNext : 1;
          lastSeenUid = Math.max(1, uidNext - 1);
          await this.saveLastSeenUid(lastSeenUid);
          logger.info(`[ImapReplyListener] Initialized lastSeenUid cursor to ${lastSeenUid}`);
          return 0;
        }

        // Fetch messages with UID > lastSeenUid
        const searchRange = `${lastSeenUid + 1}:*`;
        const messagesToProcess: any[] = [];

        for await (const message of client.fetch(searchRange, {
          uid: true,
          envelope: true,
          source: true,
        })) {
          if (message.uid > lastSeenUid) {
            messagesToProcess.push(message);
          }
        }

        for (const msg of messagesToProcess) {
          try {
            const parsed: ParsedMail = await simpleParser(msg.source);
            const fromAddr = parsed.from?.value?.[0]?.address?.toLowerCase() || "";
            const fromName = parsed.from?.value?.[0]?.name || fromAddr;
            const subject = parsed.subject || "(No Subject)";
            const textContent = (parsed.text || "").trim();
            const dateStr = parsed.date ? parsed.date.toLocaleString("fa-IR") : new Date().toLocaleString("fa-IR");

            // 1. Ignore our own outgoing emails or company email
            if (
              !fromAddr ||
              fromAddr === this.myEmail ||
              fromAddr === "urum.sima.team@gmail.com"
            ) {
              lastSeenUid = Math.max(lastSeenUid, msg.uid);
              await this.saveLastSeenUid(lastSeenUid);
              continue;
            }

            // 2. Completely suppress Mail Delivery Subsystem bounce reports and automated system notices
            if (isDeliveryFailureOrSystemNotice(fromAddr, fromName, subject, textContent)) {
              logger.info(`[ImapReplyListener] 🚫 Suppressed delivery failure notice (bounce) from "${fromName}" <${fromAddr}>: "${subject}"`);

              // Try to locate the failed recipient address from the bounce body to flag it in DB
              const bounceTargetMatch =
                textContent.match(/(?:to\s+<?|recipient:\s*<?|delivery to\s+<?)([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})>?/i) ||
                textContent.match(/<([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})>/i);

              if (bounceTargetMatch && bounceTargetMatch[1]) {
                const failedEmail = bounceTargetMatch[1].toLowerCase().trim();
                if (failedEmail !== this.myEmail && !failedEmail.includes("googlemail") && !failedEmail.includes("gmail.com")) {
                  try {
                    await prisma.opportunity.updateMany({
                      where: { primaryContactValue: { equals: failedEmail, mode: "insensitive" } },
                      data: { primaryContactVerificationStatus: "BOUNCED" },
                    });
                    await prisma.contact.updateMany({
                      where: { value: { equals: failedEmail, mode: "insensitive" } },
                      data: { verificationStatus: "BOUNCED" },
                    });
                    logger.info(`[ImapReplyListener] Marked contact "${failedEmail}" as BOUNCED in DB.`);
                  } catch (err: any) {
                    logger.warn(`[ImapReplyListener] Failed to mark bounced contact: ${err.message}`);
                  }
                }
              }

              lastSeenUid = Math.max(lastSeenUid, msg.uid);
              await this.saveLastSeenUid(lastSeenUid);
              continue; // Do NOT forward to user, do NOT count as a reply!
            }

            // 3. Completely suppress automated auto-responders, out-of-office notices, reception receipts, and empty junk
            const headersObj: Record<string, any> = {};
            if (parsed.headers) {
              if (parsed.headers instanceof Map) {
                for (const [k, v] of parsed.headers.entries()) {
                  headersObj[k.toLowerCase()] = v;
                }
              } else if (typeof parsed.headers === "object") {
                for (const [k, v] of Object.entries(parsed.headers)) {
                  headersObj[k.toLowerCase()] = v;
                }
              }
            }

            const autoCheck = detectAutomatedResponse({
              from: fromAddr,
              fromName,
              subject,
              body: textContent,
              headers: headersObj,
            });

            if (autoCheck.isAutomated) {
              logger.info(
                `[ImapReplyListener] 🤖 Suppressed automated response from "${fromName}" <${fromAddr}>: "${subject}" (Reason: ${autoCheck.reason})`
              );
              lastSeenUid = Math.max(lastSeenUid, msg.uid);
              await this.saveLastSeenUid(lastSeenUid);
              continue; // Do NOT forward to user, do NOT count as an employer reply!
            }

            logger.info(`[ImapReplyListener] 📩 New incoming email detected from "${fromName}" <${fromAddr}>: "${subject}"`);

            // Try to match with an existing Opportunity or Contact
            let matchedOpp: any = null;
            try {
              const matchedContact = await prisma.contact.findFirst({
                where: {
                  value: { contains: fromAddr, mode: "insensitive" },
                  opportunityId: { not: null },
                },
                include: { opportunity: true },
              });

              if (matchedContact?.opportunity) {
                matchedOpp = matchedContact.opportunity;
              } else {
                matchedOpp = await prisma.opportunity.findFirst({
                  where: {
                    primaryContactValue: { contains: fromAddr, mode: "insensitive" },
                  },
                });
              }

              if (matchedOpp) {
                // Update opportunity status to REPLIED
                await prisma.opportunity.update({
                  where: { id: matchedOpp.id },
                  data: {
                    status: "REPLIED" as any,
                  },
                });

                // Update outreach draft
                await prisma.outreachDraft.updateMany({
                  where: { opportunityId: matchedOpp.id },
                  data: {
                    status: "REPLIED" as any,
                    responseNotes: `پاسخ دریافت شد در ${dateStr}:\n${textContent.slice(0, 500)}`,
                  },
                });

                // Record Activity
                await prisma.activity.create({
                  data: {
                    opportunityId: matchedOpp.id,
                    type: "OUTREACH_REPLY_RECEIVED",
                    description: `پاسخ جدید از کارفرما دریافت شد: ${subject}`,
                    metadata: {
                      from: fromAddr,
                      fromName,
                      subject,
                      receivedAt: new Date().toISOString(),
                      preview: textContent.slice(0, 300),
                    },
                  },
                }).catch(() => {});
              }
            } catch (dbErr: any) {
              logger.warn(`[ImapReplyListener] DB matching error: ${dbErr.message}`);
            }

            // 1. Send IMMEDIATE EMAIL ALERT to Parsa
            const emailAlertSubject = `🚨 [پاسخ کارفرما] ${subject}`;
            const emailAlertText = `سلام پارسا جان،

یک پاسخ جدید از طرف کارفرما / مخاطب به ایمیل شما ارسال شده است:

👤 فرستنده: ${fromName} <${fromAddr}>
📋 موضوع: ${subject}
📅 زمان دریافت: ${dateStr}

💬 متن پیام کارفرما:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${textContent || "(متن به صورت فرمت HTML ارسال شده است)"}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

${
  matchedOpp
    ? `🔗 مشخصات پروژه مرتبط در سیستم:
- عنوان پروژه: ${matchedOpp.title}
- شناسه: ${matchedOpp.id}
- وضعیت پروژه: به روز شده به REPLIED (پاسخ داده شده)
- آدرس داشبورد: http://localhost:3000/opportunities/${matchedOpp.id}
`
    : ""
}
💡 برای پاسخ دادن، می‌توانید مستقیماً به همین ایمیل یا ایمیل کارفرما (${fromAddr}) ریپلای کنید.

با احترام،
سیستم مانیتورینگ هوشمند UrumSima`;

            try {
              await emailClient.sendEmail({
                to: this.alertEmail,
                subject: emailAlertSubject,
                text: emailAlertText,
              });
              logger.info(`[ImapReplyListener] Sent email alert to ${this.alertEmail} for reply from ${fromAddr}`);
            } catch (alertErr: any) {
              logger.error(`[ImapReplyListener] Failed to send email alert: ${alertErr.message}`);
            }

            // 2. Send IMMEDIATE WHATSAPP ALERT to Parsa (+989339455473)
            const waAlertMessage = `🚨 *پاسخ جدید کارفرما دریافت شد!*

👤 *فرستنده:* ${fromName} (${fromAddr})
📋 *موضوع:* ${subject}

💬 *متن پاسخ:*
${textContent.slice(0, 320)}${textContent.length > 320 ? "..." : ""}

${matchedOpp ? `🔗 *پروژه مرتبط:* ${matchedOpp.title}\n` : ""}📧 متن کامل به ایمیل شما (${this.alertEmail}) ارسال گردید.`;

            try {
              const cleanPhone = this.alertPhone.replace(/[^0-9]/g, "");
              await whatsappClient.sendTextMessage(cleanPhone, waAlertMessage);
              logger.info(`[ImapReplyListener] Sent WhatsApp alert to ${cleanPhone}`);
            } catch (waErr: any) {
              logger.warn(`[ImapReplyListener] WhatsApp alert dispatch warning: ${waErr.message}`);
            }

            lastSeenUid = Math.max(lastSeenUid, msg.uid);
            await this.saveLastSeenUid(lastSeenUid);
            processedCount++;
          } catch (msgErr: any) {
            logger.error(`[ImapReplyListener] Error processing message UID ${msg.uid}: ${msgErr.message}`);
            lastSeenUid = Math.max(lastSeenUid, msg.uid);
            await this.saveLastSeenUid(lastSeenUid);
          }
        }
      } finally {
        lock.release();
      }
    } catch (err: any) {
      logger.error(`[ImapReplyListener] Check replies error: ${err.message}`);
      if (this.client) {
        try {
          await this.client.logout();
        } catch {}
        this.client = null;
      }
    } finally {
      this.isChecking = false;
    }

    return processedCount;
  }

  /**
   * Start polling loop for client replies
   */
  start(intervalSeconds = 60) {
    if (this.isRunning) return;
    this.isRunning = true;
    logger.info(`[ImapReplyListener] Starting IMAP reply monitor (polling every ${intervalSeconds}s)...`);

    // Immediate initial check
    this.checkReplies().catch((err) => {
      logger.warn(`[ImapReplyListener] Initial check error: ${err.message}`);
    });

    this.pollTimer = setInterval(() => {
      this.checkReplies().catch((err) => {
        logger.warn(`[ImapReplyListener] Polling cycle error: ${err.message}`);
      });
    }, intervalSeconds * 1000);
  }

  /**
   * Stop polling loop
   */
  async stop() {
    this.isRunning = false;
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    if (this.client) {
      try {
        await this.client.logout();
      } catch {}
      this.client = null;
    }
    logger.info("[ImapReplyListener] Stopped.");
  }
}

export const imapReplyListener = new ImapReplyListener();
export default imapReplyListener;

