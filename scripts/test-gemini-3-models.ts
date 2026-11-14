import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
dotenv.config();

const apiKey = process.env.GEMINI_API_KEY!;

const models = [
  "gemini-3.5-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
  "gemini-3-flash-preview"
];

async function run() {
  const ai = new GoogleGenAI({ apiKey });
  for (const m of models) {
    const t0 = Date.now();
    try {
      const res = await (ai as any).models.generateContent({
        model: m,
        contents: "Return {\"status\":\"ok\"}",
        config: { responseMimeType: "application/json" }
      });
      console.log(`[PASS] ${m} in ${Date.now() - t0}ms:`, res.text?.trim());
    } catch (err: any) {
      console.log(`[FAIL] ${m} in ${Date.now() - t0}ms:`, err.message?.substring(0, 100));
    }
  }
}

run();

