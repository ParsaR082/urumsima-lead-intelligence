import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const apiKey = process.env.GEMINI_API_KEY;

async function checkOfficialModels() {
  console.log("=========================================================");
  console.log("   OFFICIAL GOOGLE GEMINI API MODEL CONFIGURATION AUDIT  ");
  console.log("=========================================================\n");

  if (!apiKey) {
    console.error("GEMINI_API_KEY is not set in .env!");
    process.exit(1);
  }

  // 1. Fetch official list of models from Google API
  console.log("Querying official models list from Generative Language API...");
  try {
    const listRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
    if (!listRes.ok) {
      console.log(`Failed to list models: HTTP ${listRes.status} ${listRes.statusText}`);
    } else {
      const data = await listRes.json();
      console.log(`Successfully fetched ${data.models?.length || 0} models from official endpoint.\n`);
      const sample = data.models?.filter((m: any) => m.supportedGenerationMethods?.includes("generateContent"));
      console.log(`Found ${sample?.length || 0} models supporting generateContent:`);
      for (const m of (sample || []).slice(0, 15)) {
        console.log(`  - ${m.name.replace("models/", "")} | displayName: "${m.displayName}" | inputLimit: ${m.inputTokenLimit}`);
      }
    }
  } catch (err: any) {
    console.warn("Direct models.list fetch error:", err.message);
  }

  // 2. Test candidate models with @google/genai
  const ai = new GoogleGenAI({ apiKey });
  const candidateModels = (process.env.GEMINI_FALLBACK_MODELS || "gemini-3.5-flash-lite,gemini-3.5-flash,gemini-3-flash-preview,gemini-2.5-flash,gemini-1.5-flash")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  console.log(`\nTesting candidate models: ${candidateModels.join(", ")}...\n`);

  for (const modelId of candidateModels) {
    console.log(`Testing model: "${modelId}"...`);
    const t0 = Date.now();
    try {
      const res = await (ai as any).models.generateContent({
        model: modelId,
        contents: "Respond with valid JSON: {\"status\": \"ok\", \"verified\": true}",
        config: {
          responseMimeType: "application/json",
        },
      });

      const latency = Date.now() - t0;
      const text = res.text || res.output_text || "";
      let validJson = false;
      try {
        const parsed = JSON.parse(text);
        if (parsed.status === "ok") validJson = true;
      } catch {}

      console.log(`  [PASS] HTTP 200 | Latency: ${latency}ms | JSON Structured Output: ${validJson ? "VALID" : "INVALID"}`);
    } catch (err: any) {
      const latency = Date.now() - t0;
      const msg = err.message || "";
      if (msg.includes("404") || msg.includes("not found")) {
        console.log(`  [INVALID_MODEL / 404] Latency: ${latency}ms | Error: Model ID not found on this API tier/endpoint.`);
      } else if (msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED")) {
        console.log(`  [RATE_LIMITED / 429] Latency: ${latency}ms | Error: Rate limit or quota reached (temporary).`);
      } else if (msg.includes("503") || msg.includes("UNAVAILABLE") || msg.includes("high demand")) {
        console.log(`  [HIGH_DEMAND / 503] Latency: ${latency}ms | Error: Model currently experiencing high demand (temporary spike).`);
      } else {
        console.log(`  [ERROR] Latency: ${latency}ms | Error: ${msg.slice(0, 100)}`);
      }
    }
  }
}

checkOfficialModels().catch(console.error);

