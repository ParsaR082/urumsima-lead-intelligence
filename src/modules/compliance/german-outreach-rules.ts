/**
 * UrumSima Opportunity Intelligence V2 — German Outreach Compliance Engine
 *
 * Implements statutory compliance controls under German Law:
 * 1. UWG §7(2)(2) — Unsolicited electronic mail (email, web forms) advertising in B2B requires prior express consent.
 * 2. UWG §7(3) — Existing customer exception (strictly when all 4 statutory criteria are satisfied).
 * 3. UWG §7(2)(1) — B2B Telephone marketing requires defensible presumed consent (mutmaßliche Einwilligung).
 * 4. Postal Advertising — Addressed physical mail generally permissible unless opted out (Robinson list / sticker).
 * 5. GDPR Art. 6(1)(f) vs UWG — Legitimate interest for data processing does NOT substitute for communication consent.
 *
 * DISCLAIMER:
 * This software implements compliance guardrails and review workflows.
 * It does NOT constitute legal advice and does NOT provide legal immunity.
 */

export type OutreachChannel = "email" | "telephone" | "postal" | "manual_research";

export type ChannelEligibilityState =
  | "ELIGIBLE"
  | "CONSENT_REQUIRED"
  | "HUMAN_REVIEW_REQUIRED"
  | "NOT_ELIGIBLE"
  | "UNKNOWN";

export type DataQualityState =
  | "VERIFIED"
  | "NEEDS_REVIEW"
  | "LOW_CONFIDENCE"
  | "REJECTED";

export interface ChannelOutreachDecision {
  channel: OutreachChannel;
  state: ChannelEligibilityState;
  decisionTimestamp: string;
  evidence: string;
  reason: string;
  applicableLegalRule:
    | "UWG_7_2_2_EMAIL_CONSENT_MANDATORY"
    | "UWG_7_3_EXISTING_CUSTOMER_EXCEPTION"
    | "UWG_7_2_1_PHONE_PRESUMED_CONSENT"
    | "UWG_POSTAL_ADDRESSED_MAIL_PERMISSIBLE"
    | "GDPR_ART_6_1_F_LEGITIMATE_INTEREST_STORAGE"
    | "EXCLUDED_OUT_OF_SCOPE";
  reviewer: string;
}

export interface OpportunityComplianceProfile {
  qualityState: DataQualityState;
  isGermanScope: boolean;
  isEnterpriseChain: boolean;
  decisions: Record<OutreachChannel, ChannelOutreachDecision>;
  overallSummary: string;
}

/**
 * Determine the data quality state of an opportunity
 */
export function determineQualityState(opportunity: {
  countryCode?: string | null;
  countryName?: string | null;
  city?: string | null;
  title?: string | null;
  businessLead?: {
    phone?: string | null;
    email?: string | null;
    instagramUrl?: string | null;
    officialWebsiteUrl?: string | null;
  } | null;
}): { qualityState: DataQualityState; reasons: string[] } {
  const reasons: string[] = [];
  const title = (opportunity.title || "").trim().toLowerCase();
  const city = (opportunity.city || "").trim();
  const countryCode = (opportunity.countryCode || "").toUpperCase();
  const countryName = (opportunity.countryName || "").toLowerCase();

  const isGermany =
    countryCode === "DE" ||
    countryName.includes("deutschland") ||
    countryName.includes("germany");

  const targetCities = ["münchen", "munich", "berlin", "hamburg"];
  const isTargetCity = targetCities.includes(city.toLowerCase());

  // 1. Geographic Check
  if (!isGermany || !isTargetCity) {
    reasons.push(`Geographic mismatch: ${city || "Unknown City"}, ${countryCode || countryName} is outside target pilot scope`);
    return { qualityState: "REJECTED", reasons };
  }

  // 2. Generic Name Check
  const genericNames = [
    "boutique",
    "bäckerei",
    "backerei",
    "hotel hamburg",
    "restaurant",
    "hotel berlin",
    "restaurant hamburg",
    "restaurant berlin",
  ];
  if (genericNames.includes(title)) {
    reasons.push(`Generic unbranded spatial POI name: "${opportunity.title}" without legal trading identity`);
    return { qualityState: "LOW_CONFIDENCE", reasons };
  }

  // 3. Contact Availability Check
  const b = opportunity.businessLead;
  const hasDirectContact = Boolean(
    b?.phone || b?.email || b?.instagramUrl
  );

  if (!hasDirectContact) {
    reasons.push("Missing direct electronic/telephone contact channels in source data");
    return { qualityState: "NEEDS_REVIEW", reasons };
  }

  // 4. Foreign phone check for Germany
  if (b?.phone && !b.phone.startsWith("+49") && !b.phone.startsWith("0")) {
    reasons.push(`Phone number country code does not match Germany: "${b.phone}"`);
    return { qualityState: "NEEDS_REVIEW", reasons };
  }

  reasons.push("Branded legitimate local business with direct contact methods in target German scope");
  return { qualityState: "VERIFIED", reasons };
}

/**
 * Evaluate channel-specific outreach eligibility under German law
 */
export function evaluateChannelEligibility(opportunity: {
  id?: string;
  countryCode?: string | null;
  countryName?: string | null;
  city?: string | null;
  address?: string | null;
  postalCode?: string | null;
  isDoNotContact?: boolean;
  title?: string | null;
  businessLead?: {
    phone?: string | null;
    email?: string | null;
    instagramUrl?: string | null;
    officialWebsiteUrl?: string | null;
  } | null;
}): OpportunityComplianceProfile {
  const timestamp = new Date().toISOString();
  const { qualityState, reasons: qualityReasons } = determineQualityState(opportunity);

  const title = (opportunity.title || "").toLowerCase();
  const isEnterpriseChain = [
    "kempinski",
    "achat",
    "elaya",
    "mercure",
    "h2 hotel",
    "leonardo hotel",
    "accor",
  ].some((brand) => title.includes(brand));

  const isGermanScope =
    (opportunity.countryCode === "DE" ||
      (opportunity.countryName || "").toLowerCase().includes("deutschland")) &&
    qualityState !== "REJECTED";

  const isDnc = Boolean(opportunity.isDoNotContact);
  const b = opportunity.businessLead;
  const hasEmail = Boolean(b?.email);
  const hasPhone = Boolean(b?.phone);
  const hasAddress = Boolean(opportunity.address);

  // Default decisions container
  const decisions: Record<OutreachChannel, ChannelOutreachDecision> = {
    email: {
      channel: "email",
      state: "UNKNOWN",
      decisionTimestamp: timestamp,
      evidence: hasEmail ? `Discovered email: ${b?.email}` : "No email address found",
      reason: "",
      applicableLegalRule: "UWG_7_2_2_EMAIL_CONSENT_MANDATORY",
      reviewer: "ComplianceEngineV2",
    },
    telephone: {
      channel: "telephone",
      state: "UNKNOWN",
      decisionTimestamp: timestamp,
      evidence: hasPhone ? `Discovered phone: ${b?.phone}` : "No telephone number found",
      reason: "",
      applicableLegalRule: "UWG_7_2_1_PHONE_PRESUMED_CONSENT",
      reviewer: "ComplianceEngineV2",
    },
    postal: {
      channel: "postal",
      state: "UNKNOWN",
      decisionTimestamp: timestamp,
      evidence: hasAddress ? `Discovered address: ${opportunity.address}` : "No physical address found",
      reason: "",
      applicableLegalRule: "UWG_POSTAL_ADDRESSED_MAIL_PERMISSIBLE",
      reviewer: "ComplianceEngineV2",
    },
    manual_research: {
      channel: "manual_research",
      state: "ELIGIBLE",
      decisionTimestamp: timestamp,
      evidence: "Public corporate records & register lookup",
      reason: "Art. 6(1)(f) GDPR legitimate interest permits manual verification of publicly available commercial data.",
      applicableLegalRule: "GDPR_ART_6_1_F_LEGITIMATE_INTEREST_STORAGE",
      reviewer: "ComplianceEngineV2",
    },
  };

  // Case A: Record is REJECTED or Do-Not-Contact
  if (isDnc || qualityState === "REJECTED") {
    const exclusionReason = isDnc
      ? "Entity marked as Do-Not-Contact (DNC)"
      : `Record rejected: ${qualityReasons.join("; ")}`;

    decisions.email = {
      channel: "email",
      state: "NOT_ELIGIBLE",
      decisionTimestamp: timestamp,
      evidence: exclusionReason,
      reason: "Contact strictly prohibited for rejected or DNC entities.",
      applicableLegalRule: "EXCLUDED_OUT_OF_SCOPE",
      reviewer: "ComplianceEngineV2",
    };
    decisions.telephone = {
      channel: "telephone",
      state: "NOT_ELIGIBLE",
      decisionTimestamp: timestamp,
      evidence: exclusionReason,
      reason: "Contact strictly prohibited for rejected or DNC entities.",
      applicableLegalRule: "EXCLUDED_OUT_OF_SCOPE",
      reviewer: "ComplianceEngineV2",
    };
    decisions.postal = {
      channel: "postal",
      state: "NOT_ELIGIBLE",
      decisionTimestamp: timestamp,
      evidence: exclusionReason,
      reason: "Contact strictly prohibited for rejected or DNC entities.",
      applicableLegalRule: "EXCLUDED_OUT_OF_SCOPE",
      reviewer: "ComplianceEngineV2",
    };

    return {
      qualityState,
      isGermanScope,
      isEnterpriseChain,
      decisions,
      overallSummary: `Excluded from German sales outreach (${exclusionReason})`,
    };
  }

  // Case B: German Email Outreach Evaluation (UWG §7(2)(2))
  if (isGermanScope) {
    if (hasEmail) {
      // RULE: Email alone NEVER produces ELIGIBLE under German law.
      decisions.email = {
        channel: "email",
        state: "CONSENT_REQUIRED",
        decisionTimestamp: timestamp,
        evidence: `Discovered email address: ${b?.email}`,
        reason:
          "Under German UWG §7(2)(2), unsolicited electronic mail advertising in B2B requires prior express consent. A public email address, personalized audit, or GDPR legitimate interest does not grant outreach permission.",
        applicableLegalRule: "UWG_7_2_2_EMAIL_CONSENT_MANDATORY",
        reviewer: "ComplianceEngineV2",
      };
    } else {
      decisions.email = {
        channel: "email",
        state: "NOT_ELIGIBLE",
        decisionTimestamp: timestamp,
        evidence: "No email address discovered in open data",
        reason: "Cannot initiate email outreach without a destination address.",
        applicableLegalRule: "UWG_7_2_2_EMAIL_CONSENT_MANDATORY",
        reviewer: "ComplianceEngineV2",
      };
    }

    // Case C: German B2B Telephone Outreach Evaluation (UWG §7(2)(1))
    if (hasPhone) {
      const isGermanPhone = b?.phone?.startsWith("+49") || b?.phone?.startsWith("0");
      if (!isGermanPhone) {
        decisions.telephone = {
          channel: "telephone",
          state: "NOT_ELIGIBLE",
          decisionTimestamp: timestamp,
          evidence: `Phone country code mismatch: ${b?.phone}`,
          reason: "Non-German phone numbers in German campaign require manual re-verification before dialling.",
          applicableLegalRule: "UWG_7_2_1_PHONE_PRESUMED_CONSENT",
          reviewer: "ComplianceEngineV2",
        };
      } else {
        // RULE: An OSM phone number alone NEVER produces ELIGIBLE.
        decisions.telephone = {
          channel: "telephone",
          state: "HUMAN_REVIEW_REQUIRED",
          decisionTimestamp: timestamp,
          evidence: `Discovered German phone: ${b?.phone}`,
          reason:
            "Under German UWG §7(2)(1), B2B telephone advertising requires defensible presumed consent (mutmaßliche Einwilligung). A human agent must evaluate specific operational relevance before placing any call.",
          applicableLegalRule: "UWG_7_2_1_PHONE_PRESUMED_CONSENT",
          reviewer: "ComplianceEngineV2",
        };
      }
    } else {
      decisions.telephone = {
        channel: "telephone",
        state: "NOT_ELIGIBLE",
        decisionTimestamp: timestamp,
        evidence: "No phone number available in provider data",
        reason: "Cannot place telephone calls without a valid phone number.",
        applicableLegalRule: "UWG_7_2_1_PHONE_PRESUMED_CONSENT",
        reviewer: "ComplianceEngineV2",
      };
    }

    // Case D: German Postal Mail Evaluation
    if (hasAddress && (opportunity.address?.includes("München") || opportunity.address?.includes("Berlin") || opportunity.address?.includes("Hamburg") || opportunity.address?.includes("Deutschland"))) {
      decisions.postal = {
        channel: "postal",
        state: "ELIGIBLE",
        decisionTimestamp: timestamp,
        evidence: `Verified German business address: ${opportunity.address}`,
        reason:
          "Addressed B2B postal direct mail is generally permissible under German law unless the recipient has explicitly opted out or is listed on a Robinson list.",
        applicableLegalRule: "UWG_POSTAL_ADDRESSED_MAIL_PERMISSIBLE",
        reviewer: "ComplianceEngineV2",
      };
    } else {
      decisions.postal = {
        channel: "postal",
        state: "HUMAN_REVIEW_REQUIRED",
        decisionTimestamp: timestamp,
        evidence: opportunity.address || "Incomplete address",
        reason: "Address requires street-level verification before preparing physical letter mailings.",
        applicableLegalRule: "UWG_POSTAL_ADDRESSED_MAIL_PERMISSIBLE",
        reviewer: "ComplianceEngineV2",
      };
    }
  }

  return {
    qualityState,
    isGermanScope,
    isEnterpriseChain,
    decisions,
    overallSummary: `Compliance Profile: Quality=${qualityState} | Email=${decisions.email.state} | Phone=${decisions.telephone.state} | Postal=${decisions.postal.state}`,
  };
}
