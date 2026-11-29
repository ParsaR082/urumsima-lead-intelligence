import prisma from "@/lib/db/prisma";
import logger from "@/lib/logger";

/**
 * Automatically marks conversation as seen when WhatsApp read receipts arrive
 */
export async function markConversationAsSeenByPhone(phone: string): Promise<boolean> {
  try {
    const cleanPhone = phone.replace(/[^0-9]/g, "");
    if (!cleanPhone || cleanPhone.length < 5) return false;

    const opp = await prisma.opportunity.findFirst({
      where: {
        OR: [
          { businessLead: { phone: { contains: cleanPhone } } },
          { businessLead: { whatsappPhone: { contains: cleanPhone } } },
          { contacts: { some: { value: { contains: cleanPhone } } } },
          { primaryContactValue: { contains: cleanPhone } },
        ],
      },
      include: {
        outreachDrafts: {
          where: { status: { in: ["SENT_MANUALLY", "REPLIED"] } },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });

    if (opp && opp.outreachDrafts.length > 0) {
      const draft = opp.outreachDrafts[0];
      const currentNotes = draft.responseNotes || "";
      if (!currentNotes.includes("[SEEN]")) {
        await prisma.outreachDraft.update({
          where: { id: draft.id },
          data: {
            responseNotes: currentNotes ? `${currentNotes} [SEEN]` : "[SEEN]",
          },
        });
        logger.info(`[ConversationService] ✔ Marked conversation for opp ${opp.id} (+${cleanPhone}) as SEEN`);
        return true;
      }
    }
    return false;
  } catch (err: any) {
    logger.error(`[ConversationService] Error marking conversation as seen: ${err.message}`);
    return false;
  }
}
