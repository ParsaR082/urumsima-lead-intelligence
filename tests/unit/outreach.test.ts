import { describe, it, expect, vi } from "vitest";
import { createOutreachDraft } from "@/modules/outreach/outreach-service";
import prisma from "@/lib/db/prisma";

describe("Outreach Preparation & Suppression Rules", () => {
  it("blocks outreach draft generation for leads flagged with do-not-contact", async () => {
    // Mock prisma finding a suppressed lead
    vi.spyOn(prisma.lead, "findUnique").mockResolvedValueOnce({
      id: "suppressed-lead-id",
      name: "Excluded Corp",
      city: "Berlin",
      countryName: "Germany",
      isDoNotContact: true,
      leadStatus: "DO_NOT_CONTACT",
      audits: [],
    } as any);

    await expect(
      createOutreachDraft({
        leadId: "suppressed-lead-id",
        channel: "EMAIL",
        language: "fa",
      })
    ).rejects.toThrow("SUPPRESSION_BLOCKED");
  });
});

