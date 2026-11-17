import { describe, it, expect, vi, beforeEach } from "vitest";
import { chatGptOutreachService } from "@/modules/ai-outreach/chatgpt-outreach.service";

describe("ChatGPT AI Outreach Service", () => {
  it("resolves target language correctly by country code", () => {
    // German speaking
    expect(chatGptOutreachService.resolveTargetLanguage("DE").code).toBe("de");
    expect(chatGptOutreachService.resolveTargetLanguage("AT").code).toBe("de");
    expect(chatGptOutreachService.resolveTargetLanguage("CH").code).toBe("de");

    // Russian speaking
    expect(chatGptOutreachService.resolveTargetLanguage("RU").code).toBe("ru");
    expect(chatGptOutreachService.resolveTargetLanguage("KZ").code).toBe("ru");

    // Arabic speaking
    expect(chatGptOutreachService.resolveTargetLanguage("AE").code).toBe("ar");
    expect(chatGptOutreachService.resolveTargetLanguage("SA").code).toBe("ar");
    expect(chatGptOutreachService.resolveTargetLanguage("QA").code).toBe("ar");

    // Spanish & Portuguese
    expect(chatGptOutreachService.resolveTargetLanguage("ES").code).toBe("es");
    expect(chatGptOutreachService.resolveTargetLanguage("MX").code).toBe("es");
    expect(chatGptOutreachService.resolveTargetLanguage("BR").code).toBe("pt");

    // French & Italian
    expect(chatGptOutreachService.resolveTargetLanguage("FR").code).toBe("fr");
    expect(chatGptOutreachService.resolveTargetLanguage("IT").code).toBe("it");

    // Persian
    expect(chatGptOutreachService.resolveTargetLanguage("IR").code).toBe("fa");

    // English fallback
    expect(chatGptOutreachService.resolveTargetLanguage("US").code).toBe("en");
    expect(chatGptOutreachService.resolveTargetLanguage("GB").code).toBe("en");
    expect(chatGptOutreachService.resolveTargetLanguage("CA").code).toBe("en");
    expect(chatGptOutreachService.resolveTargetLanguage("AU").code).toBe("en");
    expect(chatGptOutreachService.resolveTargetLanguage("GLOBAL").code).toBe("en");
  });
});

