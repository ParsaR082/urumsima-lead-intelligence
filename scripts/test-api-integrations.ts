import dotenv from "dotenv";
dotenv.config();
import { GoogleGenAI } from "@google/genai";
import { getGeminiModel } from "../src/modules/ai-scoring/gemini-service.js";
import { OverpassDiscoveryProvider } from "../src/modules/discovery/providers/overpass.provider.js";

async function run() {
  console.log("--- 1. Testing Overpass Provider ---");
  const overpass = new OverpassDiscoveryProvider();
  const resOverpass = await overpass.testConnection();
  console.log("Overpass result:", resOverpass);

  console.log("\n--- 2. Testing Gemini AI Multi-Model Connection ---");
  const configuredModel = getGeminiModel();
  const modelsToTry = [
    configuredModel,
    "gemini-3.5-flash",
    "gemini-3.5-flash-lite",
    "gemini-3-flash-preview",
    "gemini-3.8-flash",
  ].filter((v, i, a) => v && a.indexOf(v) === i);

  const start = Date.now();
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
  let succeeded = false;

  for (const model of modelsToTry) {
    try {
      const resp = await (ai as any).models.generateContent({
        model,
        contents: "Return a JSON object with status: ok",
        config: { responseMimeType: "application/json" },
      });
      console.log(`[PASS] Gemini connected with model: ${model} in ${Date.now() - start}ms:`, resp.text?.trim());
      succeeded = true;
      break;
    } catch (err: any) {
      console.log(`[WARN] Model ${model} failed (${err.message?.slice(0, 60)}), trying next...`);
    }
  }

  if (!succeeded) {
    console.error("[FAIL] All Gemini models failed.");
  }
}

run();

