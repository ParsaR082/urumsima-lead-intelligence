import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/session";
import { getProvider } from "@/modules/discovery/providers";
import { getRedisClient } from "@/lib/redis/client";
import { isGeminiConfigured, getGeminiModel } from "@/modules/ai-scoring/gemini-service";
import { GoogleGenAI } from "@google/genai";

export async function POST(request: Request) {
  try {
    await requireAuth();
    const body = await request.json();
    const { target } = body;

    if (target === "overpass") {
      const overpass = getProvider("overpass");
      if (!overpass?.testConnection) {
        return NextResponse.json({ error: "Overpass test not implemented" }, { status: 400 });
      }
      const result = await overpass.testConnection();
      return NextResponse.json(result);
    }

    if (target === "nominatim") {
      const start = Date.now();
      try {
        const res = await fetch("https://nominatim.openstreetmap.org/status.php", {
          headers: {
            "User-Agent": "UrumSima-Opportunity-Intelligence/2.0 (contact: info@urumsima.com)",
            Accept: "*/*",
          },
          signal: AbortSignal.timeout(5000),
        });
        const latency = Date.now() - start;
        if (res.ok) {
          return NextResponse.json({
            success: true,
            message: `اتصال به موتور جستجوی جهانی Nominatim (Fastly CDN) با موفقیت برقرار شد (${latency}ms)`,
            latencyMs: latency,
          });
        }
        return NextResponse.json({
          success: false,
          message: `خطای سرور Nominatim: HTTP ${res.status}`,
          latencyMs: latency,
        });
      } catch (err: any) {
        return NextResponse.json({
          success: false,
          message: `خطا در ارتباط با Nominatim: ${err.message}`,
          latencyMs: Date.now() - start,
        });
      }
    }

    if (target === "fixture") {
      const fixture = getProvider("fixture");
      const result = await fixture?.testConnection?.();
      return NextResponse.json(result || { success: true });
    }

    if (target === "redis") {
      const redis = getRedisClient();
      const start = Date.now();
      const pong = await redis.ping();
      return NextResponse.json({
        success: pong === "PONG",
        message: `Redis responded with ${pong} in ${Date.now() - start}ms`,
      });
    }

    if (target === "gemini") {
      if (!isGeminiConfigured()) {
        return NextResponse.json({
          success: false,
          skipped: true,
          message: "کلید GEMINI_API_KEY در فایل .env تعریف نشده است.",
        });
      }

      const configuredModel = getGeminiModel();
      const modelsToTry = [configuredModel, "gemini-3.5-flash-lite", "gemini-3.5-flash", "gemini-3-flash-preview"].filter(
        (v, i, a) => v && a.indexOf(v) === i
      );

      const start = Date.now();
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      let lastErr: any = null;

      for (const model of modelsToTry) {
        try {
          const resp = await (ai as any).models.generateContent({
            model,
            contents: "Return a JSON object with status: ok",
            config: { responseMimeType: "application/json" },
          });

          return NextResponse.json({
            success: true,
            message: `اتصال هوش مصنوعی Gemini با موفقیت برقرار شد (مدل فعال: ${model})`,
            latencyMs: Date.now() - start,
          });
        } catch (err: any) {
          lastErr = err;
          // Cascade to next candidate model
          continue;
        }
      }

      let errorMsg = lastErr?.message || "خطای ناشناخته در ارتباط با Gemini";
      if (errorMsg.includes("503") || errorMsg.includes("high demand")) {
        errorMsg = "ارتباط با سرور گوگل برقرار است، اما سرورهای مدل انتخابی موقتاً با بار ترافیکی بالا (503 High Demand) مواجه هستند. لطفاً لحظاتی دیگر مجدداً تلاش کنید.";
      }

      return NextResponse.json({
        success: false,
        message: errorMsg,
      });
    }

    return NextResponse.json({ error: "Unknown test target" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}

