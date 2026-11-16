import { NextRequest, NextResponse } from "next/server";
import { whatsappClient } from "@/modules/project-discovery/notifications/whatsapp-client";

export async function GET() {
  try {
    const hasCreds = whatsappClient.hasCredentials();
    if (hasCreds) {
      // Session is already authenticated and managed exclusively by the background worker.
      // Prevent spawning duplicate socket in Next.js process (which causes WhatsApp code 440 collision).
      return NextResponse.json({
        success: true,
        status: "CONNECTED",
        isConnected: true,
        userPhone: process.env.WHATSAPP_RECIPIENT_PHONE || null,
        qrDataUrl: null,
        qrRaw: null,
        lastConnectedAt: new Date(),
        lastError: null,
      });
    }

    // Only if no credentials exist and client is disconnected, trigger QR code generation
    const currentState = whatsappClient.getState();
    if (currentState.status === "DISCONNECTED") {
      whatsappClient.init().catch(() => {});
    }

    const state = whatsappClient.getState();
    return NextResponse.json({
      success: true,
      ...state,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const action = body.action || "init";

    if (action === "disconnect" || action === "logout") {
      await whatsappClient.logout();
      return NextResponse.json({ success: true, message: "Logged out and cleared session" });
    }

    if (action === "reconnect" || action === "init") {
      whatsappClient.clearSession();
      whatsappClient.init().catch(() => {});
      return NextResponse.json({ success: true, message: "Reconnecting, please scan new QR code" });
    }

    return NextResponse.json({ success: false, error: "Unknown action" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

