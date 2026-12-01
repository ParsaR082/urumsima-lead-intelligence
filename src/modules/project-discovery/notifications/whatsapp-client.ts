/* eslint-disable react-hooks/rules-of-hooks */
import makeWASocket, {
  DisconnectReason,
  useMultiFileAuthState as getMultiFileAuthState,
  fetchLatestWaWebVersion,
  WASocket,
  proto,
} from "@whiskeysockets/baileys";
import pino from "pino";
import qrcodeTerminal from "qrcode-terminal";
import QRCode from "qrcode";
import path from "node:path";
import fs from "node:fs";
import logger from "@/lib/logger";

export type WhatsAppConnectionStatus = "DISCONNECTED" | "SCAN_QR" | "CONNECTING" | "CONNECTED";

export interface WhatsAppClientState {
  status: WhatsAppConnectionStatus;
  isConnected: boolean;
  userPhone: string | null;
  qrDataUrl: string | null;
  qrRaw: string | null;
  lastConnectedAt: Date | null;
  lastError: string | null;
}

export class WhatsAppClientManager {
  private static instance: WhatsAppClientManager | null = null;
  private sock: WASocket | null = null;
  private sessionDir: string;
  private state: WhatsAppClientState = {
    status: "DISCONNECTED",
    isConnected: false,
    userPhone: null,
    qrDataUrl: null,
    qrRaw: null,
    lastConnectedAt: null,
    lastError: null,
  };
  private isInitializing = false;

  private constructor() {
    this.sessionDir = path.resolve(process.cwd(), "storage", "whatsapp-session");
    if (!fs.existsSync(this.sessionDir)) {
      fs.mkdirSync(this.sessionDir, { recursive: true });
    }
  }

  public static getInstance(): WhatsAppClientManager {
    if (!WhatsAppClientManager.instance) {
      WhatsAppClientManager.instance = new WhatsAppClientManager();
    }
    return WhatsAppClientManager.instance;
  }

  public getState(): WhatsAppClientState {
    return { ...this.state };
  }

  public hasCredentials(): boolean {
    return fs.existsSync(path.join(this.sessionDir, "creds.json"));
  }

  /**
   * Waits for WhatsApp socket to establish connection
   */
  public async waitForConnection(timeoutMs: number = 10000): Promise<boolean> {
    if (this.sock && this.state.isConnected) return true;
    if (!this.sock && !this.isInitializing) {
      this.init().catch(() => {});
    }
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      if (this.state.isConnected) return true;
      if (this.state.status === "SCAN_QR") return false;
      await new Promise((r) => setTimeout(r, 400));
    }
    return this.state.isConnected;
  }

  /**
   * Initializes Baileys WhatsApp Web client and multi-file auth
   */
  public async init(): Promise<void> {
    if (this.sock && this.state.isConnected) {
      return;
    }
    if (this.isInitializing) {
      return;
    }

    this.isInitializing = true;
    this.state.status = "CONNECTING";
    this.state.lastError = null;

    try {
      const { state, saveCreds } = await getMultiFileAuthState(this.sessionDir);

      let waVersion: [number, number, number] = [2, 3000, 1056665813];
      try {
        const latest = await fetchLatestWaWebVersion();
        if (latest?.version && Array.isArray(latest.version) && latest.version.length === 3) {
          waVersion = latest.version;
        }
      } catch (verErr: any) {
        logger.warn(`[WhatsAppClient] fetchLatestWaWebVersion fallback: ${verErr.message}`);
      }

      this.sock = makeWASocket({
        version: waVersion,
        auth: state,
        logger: pino({ level: "silent" }) as any,
        printQRInTerminal: false,
        browser: ["UrumSima Lead Intelligence", "Chrome", "1.0.0"],
        syncFullHistory: false,
      });

      this.sock.ev.on("creds.update", saveCreds);

      // Handle incoming messages (admin approvals & client replies)
      this.sock.ev.on("messages.upsert", async (chatUpdate) => {
        try {
          if (!chatUpdate.messages || chatUpdate.messages.length === 0) return;
          for (const msg of chatUpdate.messages) {
            // Ignore messages sent by ourselves
            if (msg.key.fromMe) continue;

            const remoteJid = msg.key.remoteJid || "";
            if (remoteJid.includes("@g.us")) continue; // Ignore group messages

            const senderPhone = remoteJid.split("@")[0].replace(/[^0-9]/g, "");
            const text =
              msg.message?.conversation ||
              msg.message?.extendedTextMessage?.text ||
              msg.message?.imageMessage?.caption ||
              "";

            if (!text || text.trim().length === 0) continue;

            const adminPhone = process.env.WHATSAPP_RECIPIENT_PHONE || "989339455473";

            // If the message is from the admin: check for commands (e.g. "تایید cmw...")
            if (senderPhone === adminPhone) {
              const approveMatch = text.match(/(?:تایید|ارسال|approve|send)\s+([a-zA-Z0-9_-]+)/i);

              if (approveMatch) {
                const oppId = approveMatch[1];
                logger.info(`[WhatsAppClient] Admin approval command received for Opp: ${oppId}`);
                const { chatGptOutreachService } = await import("@/modules/ai-outreach/chatgpt-outreach.service");
                await chatGptOutreachService.approveAndSendOutreach(oppId);
              }
              continue;
            }

            // Message is from an external contact / client:
            const { chatGptOutreachService } = await import("@/modules/ai-outreach/chatgpt-outreach.service");
            await chatGptOutreachService.handleIncomingReply(senderPhone, text);
          }
        } catch (msgErr: any) {
          logger.warn(`[WhatsAppClient] messages.upsert handler error: ${msgErr.message}`);
        }
      });

      // Handle message delivery & read receipts (blue double-ticks)
      this.sock.ev.on("message-receipt.update", async (receiptUpdates) => {
        try {
          for (const item of receiptUpdates) {
            if (item.receipt?.readTimestamp || item.receipt?.userJid) {
              const remoteJid = item.key?.remoteJid || "";
              const phone = remoteJid.split("@")[0].replace(/[^0-9]/g, "");
              if (phone) {
                const { markConversationAsSeenByPhone } = await import("@/modules/outreach/conversation-service");
                await markConversationAsSeenByPhone(phone);
              }
            }
          }
        } catch (err: any) {
          logger.debug(`[WhatsAppClient] message-receipt.update error: ${err.message}`);
        }
      });

      this.sock.ev.on("messages.update", async (msgUpdates) => {
        try {
          for (const update of msgUpdates) {
            // Status 3 is READ (blue double-tick in Baileys), 4 is PLAYED
            if (update.update?.status === 3 || update.update?.status === 4) {
              const remoteJid = update.key?.remoteJid || "";
              const phone = remoteJid.split("@")[0].replace(/[^0-9]/g, "");
              if (phone) {
                const { markConversationAsSeenByPhone } = await import("@/modules/outreach/conversation-service");
                await markConversationAsSeenByPhone(phone);
              }
            }
          }
        } catch (err: any) {
          logger.debug(`[WhatsAppClient] messages.update error: ${err.message}`);
        }
      });

      this.sock.ev.on("connection.update", async (update) => {
        const { connection, lastDisconnect, qr } = update;

        if (qr) {
          this.state.status = "SCAN_QR";
          this.state.isConnected = false;
          this.state.qrRaw = qr;

          try {
            this.state.qrDataUrl = await QRCode.toDataURL(qr, { margin: 2, scale: 6 });
          } catch (qrErr: any) {
            logger.warn(`[WhatsAppClient] Failed to generate QR data URL: ${qrErr.message}`);
          }

          console.log("\n========================================================");
          console.log("  📲 SCAN WHATSAPP QR CODE (اسکن بارکد واتساپ)");
          console.log("  WhatsApp > Settings > Linked Devices > Link a Device");
          console.log("========================================================\n");
          qrcodeTerminal.generate(qr, { small: true });
          console.log("\n========================================================\n");
        }

        if (connection === "open") {
          this.state.status = "CONNECTED";
          this.state.isConnected = true;
          this.state.qrDataUrl = null;
          this.state.qrRaw = null;
          this.state.lastConnectedAt = new Date();

          const rawJid = this.sock?.user?.id || "";
          const phone = rawJid.split(":")[0]?.split("@")[0] || rawJid;
          this.state.userPhone = phone;

          logger.info(`[WhatsAppClient] ✔ Connected successfully to WhatsApp as: +${phone}`);
          console.log(`\n\x1b[32m✔ [WhatsApp] Connected successfully to WhatsApp as: +${phone}\x1b[0m\n`);
        }

        if (connection === "close") {
          this.state.isConnected = false;
          this.sock = null;
          const statusCode = (lastDisconnect?.error as any)?.output?.statusCode;
          const isConflict = statusCode === 440;
          const shouldReconnect =
            statusCode !== DisconnectReason.loggedOut && !(isConflict && this.hasCredentials());

          this.state.lastError = (lastDisconnect?.error as any)?.message || `Closed with code ${statusCode}`;
          logger.warn(`[WhatsAppClient] Connection closed (code: ${statusCode}). Reconnect: ${shouldReconnect}`);

          if (statusCode === DisconnectReason.loggedOut) {
            this.state.status = "DISCONNECTED";
            this.state.userPhone = null;
            this.clearSession();
          } else if (shouldReconnect) {
            this.state.status = "CONNECTING";
            setTimeout(() => {
              this.isInitializing = false;
              this.init().catch(() => {});
            }, 3000);
          } else {
            this.state.status = "DISCONNECTED";
          }
        }
      });
    } catch (err: any) {
      this.state.status = "DISCONNECTED";
      this.state.isConnected = false;
      this.state.lastError = err.message;
      logger.error(`[WhatsAppClient] Initialization error: ${err.message}`);
    } finally {
      this.isInitializing = false;
    }
  }

  /**
   * Clean and normalize phone number to WhatsApp JID
   */
  private formatJid(phone: string): string {
    let clean = phone.replace(/[^0-9]/g, "");
    if (clean.startsWith("00")) clean = clean.slice(2);
    // Iran local mobile 0914... -> 98914...
    if (clean.startsWith("09") && clean.length === 11) {
      clean = `98${clean.slice(1)}`;
    }
    // Turkey local mobile 05... -> 905...
    if (clean.startsWith("05") && clean.length === 11) {
      clean = `90${clean.slice(1)}`;
    }
    // Iraq local mobile 07... -> 9647...
    if (clean.startsWith("07") && clean.length === 11) {
      clean = `964${clean.slice(1)}`;
    }
    // UAE local mobile 05... -> 9715...
    if (clean.startsWith("05") && clean.length === 10) {
      clean = `971${clean.slice(1)}`;
    }
    return `${clean}@s.whatsapp.net`;
  }

  /**
   * Sends text message to specified phone number
   */
  public async sendTextMessage(toPhone: string, text: string): Promise<{ success: boolean; messageId?: string; error?: string }> {
    const isReady = await this.waitForConnection(10000);
    if (!isReady || !this.sock) {
      return { success: false, error: "WhatsApp client is not connected. Please scan QR code." };
    }

    try {
      const jid = this.formatJid(toPhone);
      const res = await this.sock.sendMessage(jid, { text });
      const messageId = res?.key?.id || "local-sent";
      logger.info(`[WhatsAppClient] Sent text message to ${toPhone} (Id: ${messageId})`);
      return { success: true, messageId };
    } catch (err: any) {
      logger.error(`[WhatsAppClient] Failed to send message to ${toPhone}: ${err.message}`);
      return { success: false, error: err.message };
    }
  }

  /**
   * Sends file document (e.g. CSV report) to specified phone number
   */
  public async sendDocument(
    toPhone: string,
    filePath: string,
    fileName: string,
    caption?: string
  ): Promise<{ success: boolean; messageId?: string; error?: string }> {
    const isReady = await this.waitForConnection(10000);
    if (!isReady || !this.sock) {
      return { success: false, error: "WhatsApp client is not connected. Please scan QR code." };
    }

    if (!fs.existsSync(filePath)) {
      return { success: false, error: `File not found: ${filePath}` };
    }

    try {
      const jid = this.formatJid(toPhone);
      const fileBuffer = fs.readFileSync(filePath);
      const res = await this.sock.sendMessage(jid, {
        document: fileBuffer,
        mimetype: "text/csv",
        fileName,
        caption: caption || undefined,
      });
      const messageId = res?.key?.id || "local-sent";
      logger.info(`[WhatsAppClient] Sent document ${fileName} to ${toPhone} (Id: ${messageId})`);
      return { success: true, messageId };
    } catch (err: any) {
      logger.error(`[WhatsAppClient] Failed to send document to ${toPhone}: ${err.message}`);
      return { success: false, error: err.message };
    }
  }

  /**
   * Clears saved session files
   */
  public clearSession(): void {
    try {
      if (this.sock) {
        try {
          this.sock.end(undefined);
        } catch {}
        this.sock = null;
      }
      this.isInitializing = false;
      if (fs.existsSync(this.sessionDir)) {
        fs.rmSync(this.sessionDir, { recursive: true, force: true });
        fs.mkdirSync(this.sessionDir, { recursive: true });
      }
      this.state.status = "DISCONNECTED";
      this.state.isConnected = false;
      this.state.userPhone = null;
      this.state.qrDataUrl = null;
      this.state.qrRaw = null;
      this.state.lastError = null;
      logger.info("[WhatsAppClient] Session cleared.");
    } catch (err: any) {
      logger.warn(`[WhatsAppClient] Failed to clear session: ${err.message}`);
    }
  }

  /**
   * Explicitly disconnects and logs out
   */
  public async logout(): Promise<void> {
    if (this.sock) {
      try {
        await this.sock.logout();
      } catch {}
      this.sock = null;
    }
    this.clearSession();
  }
}

export const whatsappClient = WhatsAppClientManager.getInstance();
