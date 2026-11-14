import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
dotenv.config();

const apiKey = process.env.GEMINI_API_KEY!;

const models = [
  "gemini-2.5-flash",
  "gemini-2.0-flash",
  "gemini-1.5-flash",
  "gemini-3.8-flash",
  "gemini-3.5-flash",
];

async function run() {
  console.log("Checking Gemini models with key:", apiKey.slice(0, 8) + "...");
  const ai = new GoogleGenAI({ apiKey });

  for (const m of models) {
    const t0 = Date.now();
    try {
      const res = await (ai as any).models.generateContent({
        model: m,
        contents: "Respond in JSON: {\"status\": \"ok\"}",
        config: { responseMimeType: "application/json" }
      });
      console.log(`[PASS] ${m} -> HTTP 200 in ${Date.now() - t0}ms:`, res.text?.trim());
    } catch (err: any) {
      console.log(`[FAIL] ${m} -> Error in ${Date.now() - t0}ms:`, err.message?.substring(0, 120));
    }
  }
}

run();

