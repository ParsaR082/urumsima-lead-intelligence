import { describe, it, expect } from "vitest";
import {
  evaluateChannelEligibility,
  determineQualityState,
} from "../../src/modules/compliance/german-outreach-rules";
import { OsmBusinessAdapter } from "../../src/modules/sources/adapters/osm-business.adapter";

describe("German B2B Outreach Compliance Engine (UWG & GDPR)", () => {
  it("enforces UWG §7(2)(2): an email address alone NEVER changes email eligibility to ELIGIBLE", () => {
    const profile = evaluateChannelEligibility({
      countryCode: "DE",
      countryName: "Deutschland",
      city: "München",
      title: "Müller Café & Bäckerei",
      address: "Leopoldstraße 10, 80802 München",
      businessLead: {
        email: "info@mueller-cafe.de",
        phone: "+49 89 123456",
      },
    });

    // In Germany, cold B2B email advertising strictly requires prior express consent
    expect(profile.decisions.email.state).toBe("CONSENT_REQUIRED");
    expect(profile.decisions.email.state).not.toBe("ELIGIBLE");
    expect(profile.decisions.email.applicableLegalRule).toBe("UWG_7_2_2_EMAIL_CONSENT_MANDATORY");
    expect(profile.decisions.email.reason).toContain("UWG §7(2)(2)");
  });

  it("enforces UWG §7(2)(1): an OSM phone number alone NEVER changes telephone eligibility to ELIGIBLE", () => {
    const profile = evaluateChannelEligibility({
      countryCode: "DE",
      countryName: "Deutschland",
      city: "München",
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

  it("sets all outreach channels to NOT_ELIGIBLE for REJECTED records", () => {
    const profile = evaluateChannelEligibility({
      countryCode: "EE",
      countryName: "Estonia",
      city: "Tartu linn",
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

  it("allows addressed postal direct mail under UWG for valid German business address", () => {
    const profile = evaluateChannelEligibility({
      countryCode: "DE",
      countryName: "Deutschland",
      city: "München",
      title: "Pasinger Blumen-Boutique",
      address: "Bäckerstraße 12, 81241 München, Deutschland",
      businessLead: {
        phone: "+49 89 86369935",
      },
    });

    expect(profile.decisions.postal.state).toBe("ELIGIBLE");
    expect(profile.decisions.postal.applicableLegalRule).toBe("UWG_POSTAL_ADDRESSED_MAIL_PERMISSIBLE");
  });

  it("flags generic unbranded spatial nodes as LOW_CONFIDENCE", () => {
    const quality = determineQualityState({
      countryCode: "DE",
      countryName: "Deutschland",
      city: "Berlin",
      title: "Bäckerei",
      businessLead: {},
    });

    expect(quality.qualityState).toBe("LOW_CONFIDENCE");
    expect(quality.reasons[0]).toContain("Generic unbranded spatial POI name");
  });
});

describe("Nominatim Adapter Country & Boundary Enforcement", () => {
  const adapter = new OsmBusinessAdapter();

  it("rejects places located outside Germany when options.countryCode is DE", () => {
    const foreignPlace = {
      name: "Restoran München",
      display_name: "Restoran München, Tartu linn, Eesti",
      lat: "58.3800693", // Estonia latitude
      lon: "26.7231454", // Estonia longitude
      address: {
        country_code: "ee",
        country: "Eesti",
        city: "Tartu linn",
      },
    };

    const isValid = adapter.isValidGeographicResult(foreignPlace, {
      countryCode: "DE",
      city: "München",
    });

    expect(isValid).toBe(false);
  });

  it("accepts valid places within German boundaries", () => {
    const germanPlace = {
      name: "Müller Café & Bäckerei",
      display_name: "Müller Café & Bäckerei, Leopoldstraße, München, Deutschland",
      lat: "48.1580", // Munich latitude
      lon: "11.5830", // Munich longitude
      address: {
        country_code: "de",
        country: "Deutschland",
        city: "München",
      },
    };

    const isValid = adapter.isValidGeographicResult(germanPlace, {
      countryCode: "DE",
      city: "München",
    });

    expect(isValid).toBe(true);
  });

  it("rejects places with coordinates outside German bounding box even if tagged with DE", () => {
    const fakeGermanPlace = {
      name: "Hotel Hamburg",
      display_name: "Hotel Hamburg, Fake Location",
      lat: "-34.6037", // Buenos Aires latitude!
      lon: "-58.3816",
      address: {
        country_code: "de", // Spoofed country code
      },
    };

    const isValid = adapter.isValidGeographicResult(fakeGermanPlace, {
      countryCode: "DE",
      city: "Hamburg",
    });

    expect(isValid).toBe(false);
  });
});
