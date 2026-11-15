import { describe, it, expect } from "vitest";
import {
  isCoordinateInGermany,
  validateGermanGeography,
} from "@/modules/geo/germany-boundary";

describe("Authoritative Germany Geographic Boundary Validator", () => {
  describe("Authoritative Boundary Polygon vs Border Regions", () => {
    it("1. Netherlands / Germany Border: Aachen, Kleve, Nordhorn vs Vaals, Enschede, Nijmegen", () => {
      // Valid German border locations
      expect(isCoordinateInGermany(50.7753, 6.0839).inside).toBe(true); // Aachen
      expect(isCoordinateInGermany(51.7853, 6.1388).inside).toBe(true); // Kleve
      expect(isCoordinateInGermany(52.4333, 7.0667).inside).toBe(true); // Nordhorn

      // Nearby Dutch border locations
      expect(isCoordinateInGermany(50.7694, 6.0197).inside).toBe(false); // Vaals (~4km from Aachen)
      expect(isCoordinateInGermany(52.2215, 6.8937).inside).toBe(false); // Enschede
      expect(isCoordinateInGermany(51.8427, 5.8528).inside).toBe(false); // Nijmegen
    });

    it("2. France / Germany Border: Kehl, Saarbrücken, Weil am Rhein vs Strasbourg, Forbach, Wissembourg", () => {
      // Valid German border locations
      expect(isCoordinateInGermany(48.5714, 7.8089).inside).toBe(true); // Kehl
      expect(isCoordinateInGermany(49.2344, 6.9964).inside).toBe(true); // Saarbrücken
      expect(isCoordinateInGermany(47.5936, 7.6144).inside).toBe(true); // Weil am Rhein

      // Nearby French border locations
      expect(isCoordinateInGermany(48.5734, 7.7521).inside).toBe(false); // Strasbourg (across Rhine from Kehl)
      expect(isCoordinateInGermany(49.1866, 6.8956).inside).toBe(false); // Forbach
      expect(isCoordinateInGermany(49.0371, 7.9439).inside).toBe(false); // Wissembourg
    });

    it("3. Switzerland / Germany Border: Konstanz, Lörrach, Waldshut vs Kreuzlingen, Basel, Schaffhausen", () => {
      // Valid German border locations
      expect(isCoordinateInGermany(47.6603, 9.1758).inside).toBe(true); // Konstanz
      expect(isCoordinateInGermany(47.6156, 7.6614).inside).toBe(true); // Lörrach
      expect(isCoordinateInGermany(47.6228, 8.2144).inside).toBe(true); // Waldshut-Tiengen

      // Nearby Swiss border locations
      expect(isCoordinateInGermany(47.6469, 9.1784).inside).toBe(false); // Kreuzlingen (directly adjacent to Konstanz)
      expect(isCoordinateInGermany(47.5596, 7.5886).inside).toBe(false); // Basel
      expect(isCoordinateInGermany(47.6973, 8.6349).inside).toBe(false); // Schaffhausen
    });

    it("4. Austria / Germany Border: Berchtesgaden, Freilassing, Garmisch vs Salzburg, Kufstein, Braunau", () => {
      // Valid German border locations
      expect(isCoordinateInGermany(47.6300, 13.0010).inside).toBe(true); // Berchtesgaden
      expect(isCoordinateInGermany(47.8386, 12.9789).inside).toBe(true); // Freilassing
      expect(isCoordinateInGermany(47.4917, 11.0955).inside).toBe(true); // Garmisch-Partenkirchen

      // Nearby Austrian border locations
      expect(isCoordinateInGermany(47.8095, 13.0550).inside).toBe(false); // Salzburg (~5km from Freilassing)
      expect(isCoordinateInGermany(47.5833, 12.1667).inside).toBe(false); // Kufstein
      expect(isCoordinateInGermany(48.2567, 13.0333).inside).toBe(false); // Braunau am Inn
    });

    it("5. Poland / Germany Border: Frankfurt (Oder), Görlitz, Usedom vs Słubice, Zgorzelec, Szczecin", () => {
      // Valid German border locations
      expect(isCoordinateInGermany(52.3425, 14.5385).inside).toBe(true); // Frankfurt (Oder)
      expect(isCoordinateInGermany(51.1528, 14.9872).inside).toBe(true); // Görlitz
      expect(isCoordinateInGermany(53.8731, 13.9211).inside).toBe(true); // Usedom

      // Nearby Polish border locations
      expect(isCoordinateInGermany(52.3494, 14.5606).inside).toBe(false); // Słubice (across Oder from Frankfurt)
      expect(isCoordinateInGermany(51.1500, 15.0100).inside).toBe(false); // Zgorzelec (across Neisse from Görlitz)
      expect(isCoordinateInGermany(53.4285, 14.5528).inside).toBe(false); // Szczecin
    });

    it("6. Czech Republic / Germany Border: Zittau, Weiden, Klingenthal vs Cheb, Kraslice, Hrádek", () => {
      // Valid German border locations
      expect(isCoordinateInGermany(50.8961, 14.8072).inside).toBe(true); // Zittau
      expect(isCoordinateInGermany(49.6758, 12.1608).inside).toBe(true); // Weiden in der Oberpfalz
      expect(isCoordinateInGermany(50.3575, 12.4697).inside).toBe(true); // Klingenthal

      // Nearby Czech border locations
      expect(isCoordinateInGermany(50.0796, 12.3739).inside).toBe(false); // Cheb
      expect(isCoordinateInGermany(50.3242, 12.5117).inside).toBe(false); // Kraslice
      expect(isCoordinateInGermany(50.8528, 14.8444).inside).toBe(false); // Hrádek nad Nisou (~5km from Zittau)
    });
  });

  describe("Contradictory Evidence & Edge Case Validation", () => {
    it("rejects record when countryCode is DE but coordinates are in Austria (Salzburg)", () => {
      const res = validateGermanGeography({
        countryCode: "DE",
        countryName: "Germany",
        city: "Salzburg",
        lat: 47.8095,
        lon: 13.0550,
      });

      expect(res.isValid).toBe(false);
      expect(res.status).toBe("CONTRADICTORY_EVIDENCE");
      expect(res.evidence).toContain("Contradictory evidence");
    });

    it("rejects record when countryCode is foreign (EE, Tartu)", () => {
      const res = validateGermanGeography({
        countryCode: "EE",
        countryName: "Estonia",
        city: "Tartu",
        lat: 58.3780,
        lon: 26.7290,
      });

      expect(res.isValid).toBe(false);
      expect(res.status).toBe("REJECTED_FOREIGN");
    });

    it("rejects record based on preliminary bounding box (Buenos Aires)", () => {
      const res = validateGermanGeography({
        countryCode: "AR",
        city: "Buenos Aires",
        lat: -34.6037,
        lon: -58.3816,
      });

      expect(res.isValid).toBe(false);
      expect(res.status).toBe("REJECTED_FOREIGN");
    });

    it("does not accept city name alone as proof of country membership", () => {
      const res = validateGermanGeography({
        city: "München",
        countryCode: null,
        countryName: null,
        lat: null,
        lon: null,
      });

      expect(res.isValid).toBe(false);
      expect(res.status).toBe("INSUFFICIENT_DATA");
      expect(res.evidence).toContain("City name alone");
    });

    it("accepts valid German postal code and DE country when coordinates are missing", () => {
      const res = validateGermanGeography({
        city: "München",
        countryCode: "DE",
        postalCode: "80331",
        address: "Marienplatz 1, 80331 München, Deutschland",
        lat: null,
        lon: null,
      });

      expect(res.isValid).toBe(true);
      expect(res.status).toBe("VERIFIED_GERMAN");
      expect(res.boundaryMethod).toBe("POSTAL_FALLBACK");
    });
  });
});

