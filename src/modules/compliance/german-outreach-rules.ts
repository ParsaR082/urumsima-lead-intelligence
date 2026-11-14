/**
 * UrumSima Opportunity Intelligence V2 — German Outreach Compliance Engine
 *
 * Implements statutory compliance controls under German Law:
 * 1. UWG §7(2)(2) — Unsolicited electronic mail (email, web forms) advertising in B2B requires prior express consent.
 * 2. UWG §7(3) — Existing customer exception (strictly when all 4 statutory criteria are satisfied).
 * 3. UWG §7(2)(1) — B2B Telephone marketing requires defensible presumed consent (mutmaßliche Einwilligung).
 *    Approval Gate: requires human review documenting concrete business reason, evidence, intended subject, reviewer, timestamp.
 * 4. Postal Advertising — Addressed physical mail requires recipient type evaluation, GDPR Art. 6(1)(f) balancing test,
 *    and suppression / Robinson list check. Default: HUMAN_REVIEW_REQUIRED.
 * 5. GDPR Art. 21 — Unconditional right to object to direct marketing: processing halts immediately upon objection.
 * 6. GDPR Art. 6(1)(f) vs UWG — Legitimate interest for data processing does NOT substitute for communication consent.
 *
 * DISCLAIMER:
 * This software implements compliance guardrails and review workflows.
 * It does NOT constitute legal advice and does NOT provide legal immunity.
 */

import { validateGermanGeography, GeographicValidationResult } from "../geo/germany-boundary";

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
    | "UWG_7_1_POSTAL_CORPORATE_VERIFIED"
    | "GDPR_ART_6_1_F_POSTAL_LIA_REQUIRED"
    | "GDPR_ART_21_DIRECT_MARKETING_OBJECTION"
    | "GDPR_ART_6_1_F_LEGITIMATE_INTEREST_STORAGE"
    | "EXCLUDED_OUT_OF_SCOPE";
  reviewer: string;
  recipientType?: "CORPORATE_ENTITY" | "SOLE_PROPRIETOR" | "NATURAL_PERSON" | "UNKNOWN";
  reviewMetadata?: Record<string, any>;
}

export interface TelephoneApprovalReview {
  concreteReason: string;
  presumedConsentEvidence: string;
  intendedSubject: string;
  reviewerIdentity: string;
  reviewTimestamp?: string;
  decision: "APPROVED" | "REJECTED";
  decisionRationale?: string;
}

export interface PostalComplianceReview {
  recipientType: "CORPORATE_ENTITY" | "SOLE_PROPRIETOR" | "NATURAL_PERSON";
  lawfulBasis: "GDPR_ART_6_1_F_BALANCING_TEST" | "CONSENT";
  addressSource: string;
  objectionsChecked: boolean;
  hasActiveObjection: boolean;
  reviewerIdentity: string;
  reviewTimestamp?: string;
  decision: "APPROVED" | "REJECTED";
  decisionRationale?: string;
}

export interface OpportunityComplianceProfile {
  qualityState: DataQualityState;
  isGermanScope: boolean;
  isEnterpriseChain: boolean;
  geoValidation: GeographicValidationResult;
  decisions: Record<OutreachChannel, ChannelOutreachDecision>;
  overallSummary: string;
}

/**
 * Validates a human telephone approval review payload
 */
export function validateTelephoneReview(review: TelephoneApprovalReview): {
  isValid: boolean;
  error?: string;
} {
  if (!review.reviewerIdentity || review.reviewerIdentity.trim().length < 2) {
    return { isValid: false, error: "Reviewer identity is required." };
  }

  if (review.decision === "REJECTED") {
    return { isValid: true };
  }

  const reason = (review.concreteReason || "").trim();
  const evidence = (review.presumedConsentEvidence || "").trim();
  const subject = (review.intendedSubject || "").trim();

  if (reason.length < 15) {
    return {
      isValid: false,
      error: "Concrete reason must be at least 15 characters documenting recipient-specific operational circumstances.",
    };
  }

  // Reject generic superficial claims
  const genericPatterns = [
    /needs? a? website/i,
    /website design/i,
    /found (in|on) osm/i,
    /good lead/i,
    /could use seo/i,
    /potential client/i,
  ];
  if (genericPatterns.some((p) => p.test(reason))) {
    return {
      isValid: false,
      error:
        "Generic website-need or OSM listing is legally insufficient under BGH precedent. Concrete recipient-specific operational necessity must be established.",
    };
  }

  if (evidence.length < 15) {
    return {
      isValid: false,
      error: "Presumed consent evidence must be at least 15 characters documenting factual verification.",
    };
  }

  if (subject.length < 5) {
    return {
      isValid: false,
      error: "Intended call subject must be at least 5 characters.",
    };
  }

  return { isValid: true };
}

/**
 * Validates a human postal compliance review payload
 */
export function validatePostalReview(review: PostalComplianceReview): {
  isValid: boolean;
  error?: string;
} {
  if (!review.reviewerIdentity || review.reviewerIdentity.trim().length < 2) {
    return { isValid: false, error: "Reviewer identity is required." };
  }

  if (review.hasActiveObjection) {
    if (review.decision === "APPROVED") {
      return {
        isValid: false,
        error: "GDPR Art. 21: Postal outreach cannot be approved when an active objection or Robinson list entry exists.",
      };
    }
    return { isValid: true };
  }

  if (review.decision === "REJECTED") {
    return { isValid: true };
  }

  if (!review.objectionsChecked) {
    return {
      isValid: false,
      error: "Suppression and Robinson list check must be verified prior to approval.",
    };
  }

  if (!review.addressSource || review.addressSource.trim().length < 4) {
    return {
      isValid: false,
      error: "Authoritative address source (e.g. Handelsregister, Impressum) must be recorded.",
    };
  }

  return { isValid: true };
}

/**
 * Determine the data quality state of an opportunity using authoritative geographic boundary validation
 */
export function determineQualityState(opportunity: {
  countryCode?: string | null;
  countryName?: string | null;
  city?: string | null;
  address?: string | null;
  postalCode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  title?: string | null;
  businessLead?: {
    phone?: string | null;
    email?: string | null;
    instagramUrl?: string | null;
    officialWebsiteUrl?: string | null;
  } | null;
}): { qualityState: DataQualityState; reasons: string[]; geoValidation: GeographicValidationResult } {
  const reasons: string[] = [];
  const title = (opportunity.title || "").trim().toLowerCase();
  const city = (opportunity.city || "").trim();

  // 1. Authoritative Geographic Boundary Validation
  const geoValidation = validateGermanGeography({
    lat: opportunity.latitude,
    lon: opportunity.longitude,
    countryCode: opportunity.countryCode,
    countryName: opportunity.countryName,
    city: opportunity.city,
    address: opportunity.address,
    postalCode: opportunity.postalCode,
  });

  if (!geoValidation.isValid) {
    reasons.push(`Geographic boundary rejection: ${geoValidation.evidence}`);
    return { qualityState: "REJECTED", reasons, geoValidation };
  }

  // 1.5 Target Pilot Cities Check (Munich, Berlin, Hamburg)
  const targetCities = ["münchen", "munich", "berlin", "hamburg"];
  const isTargetCity = targetCities.some((tc) => city.toLowerCase().includes(tc));
  if (city && !isTargetCity) {
    reasons.push(
      `Target city scope mismatch: "${city}" is outside pilot target cities (Munich, Berlin, Hamburg)`
    );
    return { qualityState: "REJECTED", reasons, geoValidation };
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
    return { qualityState: "LOW_CONFIDENCE", reasons, geoValidation };
  }

  // 3. Contact Availability Check
  const b = opportunity.businessLead;
  const hasDirectContact = Boolean(b?.phone || b?.email || b?.instagramUrl);

  if (!hasDirectContact) {
    reasons.push("Missing direct electronic/telephone contact channels in source data");
    return { qualityState: "NEEDS_REVIEW", reasons, geoValidation };
  }

  // 4. Foreign phone check for Germany
  if (b?.phone && !b.phone.startsWith("+49") && !b.phone.startsWith("0")) {
    reasons.push(`Phone number country code does not match Germany: "${b.phone}"`);
    return { qualityState: "NEEDS_REVIEW", reasons, geoValidation };
  }

  reasons.push("Branded legitimate local business with direct contact methods in target German scope");
  return { qualityState: "VERIFIED", reasons, geoValidation };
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
  latitude?: number | null;
  longitude?: number | null;
  isDoNotContact?: boolean;
  doNotContactReason?: string | null;
  title?: string | null;
  businessLead?: {
    phone?: string | null;
    email?: string | null;
    instagramUrl?: string | null;
    officialWebsiteUrl?: string | null;
  } | null;
  telephoneReview?: TelephoneApprovalReview;
  postalReview?: PostalComplianceReview;
}): OpportunityComplianceProfile {
  const timestamp = new Date().toISOString();
  const { qualityState, reasons: qualityReasons, geoValidation } = determineQualityState(opportunity);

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

  const isGermanScope = geoValidation.isValid && qualityState !== "REJECTED";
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
      applicableLegalRule: "GDPR_ART_6_1_F_POSTAL_LIA_REQUIRED",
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

  // Case A: Record is REJECTED or Do-Not-Contact / GDPR Art. 21 Objection
  if (isDnc || qualityState === "REJECTED") {
    const isObjection = isDnc;
    const rule = isObjection
      ? "GDPR_ART_21_DIRECT_MARKETING_OBJECTION"
      : "EXCLUDED_OUT_OF_SCOPE";

    const reason = isObjection
      ? `GDPR Art. 21: Entity exercised right to object or is on suppression list (${opportunity.doNotContactReason || "Do-Not-Contact"}). Direct marketing processing halted.`
      : `Geographic or quality rejection: ${qualityReasons.join("; ")}`;

    decisions.email = {
      channel: "email",
      state: "NOT_ELIGIBLE",
      decisionTimestamp: timestamp,
      evidence: "Suppression / exclusion record",
      reason,
      applicableLegalRule: rule,
      reviewer: "ComplianceEngineV2",
    };
    decisions.telephone = {
      channel: "telephone",
      state: "NOT_ELIGIBLE",
      decisionTimestamp: timestamp,
      evidence: "Suppression / exclusion record",
      reason,
      applicableLegalRule: rule,
      reviewer: "ComplianceEngineV2",
    };
    decisions.postal = {
      channel: "postal",
      state: "NOT_ELIGIBLE",
      decisionTimestamp: timestamp,
      evidence: "Suppression / exclusion record",
      reason,
      applicableLegalRule: rule,
      reviewer: "ComplianceEngineV2",
    };

    return {
      qualityState,
      isGermanScope,
      isEnterpriseChain,
      geoValidation,
      decisions,
      overallSummary: `Excluded from German sales outreach (${reason})`,
    };
  }

  // Case B: German Email Outreach Evaluation (UWG §7(2)(2))
  if (isGermanScope) {
    if (hasEmail) {
      // RULE: Cold email alone NEVER produces ELIGIBLE under German law.
      decisions.email = {
        channel: "email",
        state: "CONSENT_REQUIRED",
        decisionTimestamp: timestamp,
        evidence: `Discovered email address: ${b?.email}`,
        reason:
          "Under German UWG §7(2)(2), unsolicited electronic mail advertising in B2B requires prior express opt-in consent. A public email address, personalized audit, or GDPR legitimate interest does not grant outreach permission.",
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
        // Check if an explicit human review gate has been passed
        if (opportunity.telephoneReview) {
          const reviewValidation = validateTelephoneReview(opportunity.telephoneReview);
          if (reviewValidation.isValid && opportunity.telephoneReview.decision === "APPROVED") {
            decisions.telephone = {
              channel: "telephone",
              state: "ELIGIBLE",
              decisionTimestamp: opportunity.telephoneReview.reviewTimestamp || timestamp,
              evidence: `Presumed consent established: ${opportunity.telephoneReview.presumedConsentEvidence}`,
              reason: `Approved by reviewer: ${opportunity.telephoneReview.concreteReason} (Subject: ${opportunity.telephoneReview.intendedSubject})`,
              applicableLegalRule: "UWG_7_2_1_PHONE_PRESUMED_CONSENT",
              reviewer: opportunity.telephoneReview.reviewerIdentity,
              reviewMetadata: {
                concreteReason: opportunity.telephoneReview.concreteReason,
                intendedSubject: opportunity.telephoneReview.intendedSubject,
                decisionRationale: opportunity.telephoneReview.decisionRationale,
              },
            };
          } else {
            decisions.telephone = {
              channel: "telephone",
              state: opportunity.telephoneReview.decision === "REJECTED" ? "NOT_ELIGIBLE" : "HUMAN_REVIEW_REQUIRED",
              decisionTimestamp: opportunity.telephoneReview.reviewTimestamp || timestamp,
              evidence: `Review decision: ${opportunity.telephoneReview.decision}`,
              reason: reviewValidation.error || opportunity.telephoneReview.decisionRationale || "Telephone review rejected.",
              applicableLegalRule: "UWG_7_2_1_PHONE_PRESUMED_CONSENT",
              reviewer: opportunity.telephoneReview.reviewerIdentity,
            };
          }
        } else {
          // Default: An OSM phone number alone NEVER produces ELIGIBLE.
          decisions.telephone = {
            channel: "telephone",
            state: "HUMAN_REVIEW_REQUIRED",
            decisionTimestamp: timestamp,
            evidence: `Discovered German phone: ${b?.phone}`,
            reason:
              "Under German UWG §7(2)(1), B2B telephone advertising requires defensible presumed consent (mutmaßliche Einwilligung). A human agent must record concrete operational justification before placing any call.",
            applicableLegalRule: "UWG_7_2_1_PHONE_PRESUMED_CONSENT",
            reviewer: "ComplianceEngineV2",
          };
        }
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

    // Case D: German Postal Mail Evaluation (GDPR Art. 6(1)(f) & UWG §7(1))
    if (hasAddress) {
      if (opportunity.postalReview) {
        const pValidation = validatePostalReview(opportunity.postalReview);
        if (pValidation.isValid && opportunity.postalReview.decision === "APPROVED") {
          const isCorp = opportunity.postalReview.recipientType === "CORPORATE_ENTITY";
          decisions.postal = {
            channel: "postal",
            state: "ELIGIBLE",
            decisionTimestamp: opportunity.postalReview.reviewTimestamp || timestamp,
            evidence: `Verified address from ${opportunity.postalReview.addressSource}: ${opportunity.address} (Recipient: ${opportunity.postalReview.recipientType})`,
            reason: isCorp
              ? "Verified corporate entity (GmbH/AG) with documented address and Robinson list check. Permissible under UWG §7(1)."
              : "Documented Legitimate Interest Assessment (LIA) for business contact under GDPR Art. 6(1)(f). Robinson list check passed.",
            applicableLegalRule: isCorp
              ? "UWG_7_1_POSTAL_CORPORATE_VERIFIED"
              : "GDPR_ART_6_1_F_POSTAL_LIA_REQUIRED",
            reviewer: opportunity.postalReview.reviewerIdentity,
            recipientType: opportunity.postalReview.recipientType,
            reviewMetadata: {
              addressSource: opportunity.postalReview.addressSource,
              lawfulBasis: opportunity.postalReview.lawfulBasis,
              objectionsChecked: opportunity.postalReview.objectionsChecked,
            },
          };
        } else {
          decisions.postal = {
            channel: "postal",
            state: opportunity.postalReview.decision === "REJECTED" ? "NOT_ELIGIBLE" : "HUMAN_REVIEW_REQUIRED",
            decisionTimestamp: opportunity.postalReview.reviewTimestamp || timestamp,
            evidence: `Postal review decision: ${opportunity.postalReview.decision}`,
            reason: pValidation.error || opportunity.postalReview.decisionRationale || "Postal review rejected.",
            applicableLegalRule: "GDPR_ART_6_1_F_POSTAL_LIA_REQUIRED",
            reviewer: opportunity.postalReview.reviewerIdentity,
          };
        }
      } else {
        // Default: A postal address alone NEVER automatically produces ELIGIBLE.
        decisions.postal = {
          channel: "postal",
          state: "HUMAN_REVIEW_REQUIRED",
          decisionTimestamp: timestamp,
          evidence: `Discovered German address in open data: ${opportunity.address}`,
          reason:
            "A postal address alone does not authorize direct mail. Recipient type (corporate entity vs natural person/sole proprietor), GDPR Art. 6(1)(f) legitimate interest balancing, and Robinson/suppression list checks must be reviewed by a human agent before physical dispatch.",
          applicableLegalRule: "GDPR_ART_6_1_F_POSTAL_LIA_REQUIRED",
          reviewer: "ComplianceEngineV2",
          recipientType: "UNKNOWN",
        };
      }
    } else {
      decisions.postal = {
        channel: "postal",
        state: "NOT_ELIGIBLE",
        decisionTimestamp: timestamp,
        evidence: "No physical street address available",
        reason: "Cannot dispatch physical letter mailings without a verified street address.",
        applicableLegalRule: "GDPR_ART_6_1_F_POSTAL_LIA_REQUIRED",
        reviewer: "ComplianceEngineV2",
      };
    }
  }

  return {
    qualityState,
    isGermanScope,
    isEnterpriseChain,
    geoValidation,
    decisions,
    overallSummary: `Compliance Profile: Quality=${qualityState} | Email=${decisions.email.state} | Phone=${decisions.telephone.state} | Postal=${decisions.postal.state}`,
  };
}
