import { describe, it, expect } from "vitest";
import {
  evaluateChannelEligibility,
  determineQualityState,
  validateTelephoneReview,
  validatePostalReview,
  TelephoneApprovalReview,
  PostalComplianceReview,
} from "../../src/modules/compliance/german-outreach-rules";
import { OsmBusinessAdapter } from "../../src/modules/sources/adapters/osm-business.adapter";

describe("German B2B Outreach Compliance Engine (UWG & GDPR)", () => {
  it("enforces UWG §7(2)(2): an email address alone NEVER changes email eligibility to ELIGIBLE", () => {
    const profile = evaluateChannelEligibility({
      countryCode: "DE",
      countryName: "Deutschland",
      city: "München",
      latitude: 48.1351,
      longitude: 11.582,
      title: "Müller Café & Bäckerei",
      address: "Leopoldstraße 10, 80802 München",
      businessLead: {
        email: "info@mueller-cafe.de",
        phone: "+49 89 123456",
      },
    });

    // In Germany, cold B2B email advertising strictly requires prior express opt-in consent
    expect(profile.decisions.email.state).toBe("CONSENT_REQUIRED");
    expect(profile.decisions.email.state).not.toBe("ELIGIBLE");
    expect(profile.decisions.email.applicableLegalRule).toBe("UWG_7_2_2_EMAIL_CONSENT_MANDATORY");
    expect(profile.decisions.email.reason).toContain("UWG §7(2)(2)");
  });

  it("enforces UWG §7(2)(1): an OSM phone number alone produces HUMAN_REVIEW_REQUIRED, never ELIGIBLE", () => {
    const profile = evaluateChannelEligibility({
      countryCode: "DE",
      countryName: "Deutschland",
      city: "München",
      latitude: 48.1351,
      longitude: 11.582,
      title: "Griechische Bäckerei Palios",
      address: "Goethestraße 5, 80336 München",
      businessLead: {
        phone: "+49 89 51089601",
      },
    });

    // Calls require human evaluation of presumed consent (mutmaßliche Einwilligung)
    expect(profile.decisions.telephone.state).toBe("HUMAN_REVIEW_REQUIRED");
    expect(profile.decisions.telephone.state).not.toBe("ELIGIBLE");
    expect(profile.decisions.telephone.applicableLegalRule).toBe("UWG_7_2_1_PHONE_PRESUMED_CONSENT");
    expect(profile.decisions.telephone.reason).toContain("mutmaßliche Einwilligung");
  });

  it("telephone approval gate: rejects generic claims and requires concrete business operational reason", () => {
    const genericReview: TelephoneApprovalReview = {
      concreteReason: "They need a website and design",
      presumedConsentEvidence: "Found phone number in OSM database",
      intendedSubject: "Web Design Services",
      reviewerIdentity: "sales@urumsima.local",
      decision: "APPROVED",
    };

    const result = validateTelephoneReview(genericReview);
    expect(result.isValid).toBe(false);
    expect(result.error).toContain("Generic website-need");

    // Valid review with concrete operational relevance
    const validReview: TelephoneApprovalReview = {
      concreteReason:
        "The bakery website table booking widget returns 500 error during weekend peak hours causing customer churn.",
      presumedConsentEvidence:
        "Verified via live website audit; verified owner publicly requested local IT vendor support.",
      intendedSubject: "Table reservation system repair",
      reviewerIdentity: "compliance_officer@urumsima.local",
      decision: "APPROVED",
    };

    const validResult = validateTelephoneReview(validReview);
    expect(validResult.isValid).toBe(true);

    // When evaluated with approved review, telephone becomes ELIGIBLE
    const profile = evaluateChannelEligibility({
      countryCode: "DE",
      city: "München",
      latitude: 48.1351,
      longitude: 11.582,
      title: "Griechische Bäckerei Palios",
      address: "Goethestraße 5, 80336 München",
      businessLead: { phone: "+49 89 51089601" },
      telephoneReview: validReview,
    });

    expect(profile.decisions.telephone.state).toBe("ELIGIBLE");
    expect(profile.decisions.telephone.reviewer).toBe("compliance_officer@urumsima.local");
  });

  it("postal outreach: address alone produces HUMAN_REVIEW_REQUIRED, NEVER ELIGIBLE by default", () => {
    const profile = evaluateChannelEligibility({
      countryCode: "DE",
      countryName: "Deutschland",
      city: "München",
      latitude: 48.1351,
      longitude: 11.582,
      title: "Pasinger Blumen-Boutique",
      address: "Bäckerstraße 12, 81241 München, Deutschland",
      businessLead: {
        phone: "+49 89 86369935",
      },
    });

    // A postal address alone does NOT authorize direct mail
    expect(profile.decisions.postal.state).toBe("HUMAN_REVIEW_REQUIRED");
    expect(profile.decisions.postal.state).not.toBe("ELIGIBLE");
    expect(profile.decisions.postal.applicableLegalRule).toBe("GDPR_ART_6_1_F_POSTAL_LIA_REQUIRED");
    expect(profile.decisions.postal.reason).toContain("A postal address alone does not authorize direct mail");
  });

  it("postal approval gate: requires corporate verification, LIA, and Robinson list check", () => {
    // Valid review for corporate entity
    const corpReview: PostalComplianceReview = {
      recipientType: "CORPORATE_ENTITY",
      lawfulBasis: "GDPR_ART_6_1_F_BALANCING_TEST",
      addressSource: "Handelsregister B (HRB 12345)",
      objectionsChecked: true,
      hasActiveObjection: false,
      reviewerIdentity: "legal_reviewer@urumsima.local",
      decision: "APPROVED",
    };

    const validResult = validatePostalReview(corpReview);
    expect(validResult.isValid).toBe(true);

    const profile = evaluateChannelEligibility({
      countryCode: "DE",
      city: "München",
      latitude: 48.1351,
      longitude: 11.582,
      title: "Hotel Vier Jahreszeiten Kempinski München",
      address: "Maximilianstraße 17, 80539 München",
      businessLead: { phone: "+49 89 21250" },
      postalReview: corpReview,
    });

    expect(profile.decisions.postal.state).toBe("ELIGIBLE");
    expect(profile.decisions.postal.applicableLegalRule).toBe("UWG_7_1_POSTAL_CORPORATE_VERIFIED");
    expect(profile.decisions.postal.recipientType).toBe("CORPORATE_ENTITY");
  });

  it("GDPR Art. 21: halts direct marketing processing immediately upon objection / DNC", () => {
    const profile = evaluateChannelEligibility({
      countryCode: "DE",
      city: "Berlin",
      latitude: 52.52,
      longitude: 13.405,
      title: "Hotel Berlin, Berlin",
      address: "Lützowplatz 17, 10785 Berlin",
      isDoNotContact: true,
      doNotContactReason: "Recipient exercised GDPR Art. 21 right to object",
      businessLead: {
        email: "info@hotel-berlin.de",
        phone: "+49 30 26050",
      },
    });

    expect(profile.decisions.email.state).toBe("NOT_ELIGIBLE");
    expect(profile.decisions.telephone.state).toBe("NOT_ELIGIBLE");
    expect(profile.decisions.postal.state).toBe("NOT_ELIGIBLE");
    expect(profile.decisions.email.applicableLegalRule).toBe("GDPR_ART_21_DIRECT_MARKETING_OBJECTION");
    expect(profile.decisions.postal.reason).toContain("GDPR Art. 21");
  });

  it("sets all outreach channels to NOT_ELIGIBLE for REJECTED foreign records", () => {
    const profile = evaluateChannelEligibility({
      countryCode: "EE",
      countryName: "Estonia",
      city: "Tartu linn",
      latitude: 58.378,
      longitude: 26.729,
      title: "Restoran München",
      address: "Raekoja plats 13, 51004 Tartu",
      businessLead: {
        phone: "+372 53080066",
      },
    });

    expect(profile.qualityState).toBe("REJECTED");
    expect(profile.decisions.email.state).toBe("NOT_ELIGIBLE");
    expect(profile.decisions.telephone.state).toBe("NOT_ELIGIBLE");
    expect(profile.decisions.postal.state).toBe("NOT_ELIGIBLE");
    expect(profile.decisions.manual_research.state).toBe("ELIGIBLE"); // Manual research into provenance is permitted
  });

  it("flags generic unbranded spatial nodes as LOW_CONFIDENCE", () => {
    const quality = determineQualityState({
      countryCode: "DE",
      countryName: "Deutschland",
      city: "Berlin",
      latitude: 52.52,
      longitude: 13.405,
      title: "Bäckerei",
      businessLead: {},
    });

    expect(quality.qualityState).toBe("LOW_CONFIDENCE");
    expect(quality.reasons[0]).toContain("Generic unbranded spatial POI name");
  });
});

describe("Nominatim Adapter Country & Boundary Enforcement", () => {
  const adapter = new OsmBusinessAdapter();

  it("rejects places located outside Germany boundary when options.countryCode is DE", () => {
    const foreignPlace = {
      name: "Restoran München",
      lat: "58.3780",
      lon: "26.7290",
      address: { country_code: "ee", country: "Estonia" },
    };

    expect(adapter.isValidGeographicResult(foreignPlace, { countryCode: "DE" })).toBe(false);
  });

  it("rejects contradictory evidence: claimed country=de but coordinates in Austria (Salzburg)", () => {
    const contradictoryPlace = {
      name: "Salzburg Hotel",
      lat: "47.8095",
      lon: "13.0550",
      address: { country_code: "de", country: "Germany" },
    };

    expect(adapter.isValidGeographicResult(contradictoryPlace, { countryCode: "DE" })).toBe(false);
  });

  it("accepts valid German places verified by authoritative boundary polygon", () => {
    const validPlace = {
      name: "Müller Café & Bäckerei",
      lat: "48.1351",
      lon: "11.5820",
      address: { country_code: "de", country: "Deutschland", city: "München" },
    };

    expect(adapter.isValidGeographicResult(validPlace, { countryCode: "DE" })).toBe(true);
  });
});
