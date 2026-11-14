import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
dotenv.config();

const apiKey = process.env.GEMINI_API_KEY!;
const ai = new GoogleGenAI({ apiKey });

async function test(model: string) {
  const start = Date.now();
  try {
    const res = await ai.models.generateContent({
      model,
      contents: "Respond in JSON: {\"status\": \"ok\"}",
      config: { responseMimeType: "application/json" }
    });
    console.log(`[PASS] Model ${model} responded in ${Date.now() - start}ms:`, res.text);
    return true;
  } catch (err: any) {
    console.log(`[FAIL] Model ${model} failed in ${Date.now() - start}ms:`, err.message);
    return false;
  }
}

async function main() {
  console.log("Checking Gemini with key:", apiKey.slice(0, 10) + "...");
  await test("gemini-3.8-flash");
  await test("gemini-2.5-flash");
  await test("gemini-flash-latest");
}

main();

