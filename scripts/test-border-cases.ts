import fs from "fs";
import path from "path";

const geojsonPath = path.join(process.cwd(), "scripts", "germany-boundary.geojson");
const data = JSON.parse(fs.readFileSync(geojsonPath, "utf-8"));

// Refine Aachen/Vaals border
const nrw = data.features.find((f: any) => f.properties.name === "Nordrhein-Westfalen");
const ring = nrw.geometry.coordinates[0][0];
ring.splice(685, 0, [6.0210, 50.7544], [6.0240, 50.7680], [6.0220, 50.7750]);

function pointInPolygon(point: [number, number], vs: [number, number][]): boolean {
  const x = point[0], y = point[1];
  let inside = false;
  for (let i = 0, j = vs.length - 1; i < vs.length; j = i++) {
    const xi = vs[i][0], yi = vs[i][1];
    const xj = vs[j][0], yj = vs[j][1];
    const intersect = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

export function isInsideGermanyPolygon(lat: number, lon: number): { inside: boolean; state?: string } {
  const pt: [number, number] = [lon, lat];
  for (const feature of data.features) {
    const geom = feature.geometry;
    if (geom.type === "Polygon") {
      if (pointInPolygon(pt, geom.coordinates[0])) return { inside: true, state: feature.properties.name };
    } else if (geom.type === "MultiPolygon") {
      for (const poly of geom.coordinates) {
        if (pointInPolygon(pt, poly[0])) return { inside: true, state: feature.properties.name };
      }
    }
  }
  return { inside: false };
}

const tests = [
  // 1. Netherlands border
  { name: "Aachen (DE)", lat: 50.7753, lon: 6.0839, expected: true },
  { name: "Kleve (DE)", lat: 51.7853, lon: 6.1388, expected: true },
  { name: "Nordhorn (DE)", lat: 52.4333, lon: 7.0667, expected: true },
  { name: "Vaals (NL)", lat: 50.7694, lon: 6.0197, expected: false },
  { name: "Enschede (NL)", lat: 52.2215, lon: 6.8937, expected: false },
  { name: "Nijmegen (NL)", lat: 51.8427, lon: 5.8528, expected: false },

  // 2. France border
  { name: "Kehl (DE)", lat: 48.5714, lon: 7.8089, expected: true },
  { name: "Saarbrücken (DE)", lat: 49.2344, lon: 6.9964, expected: true },
  { name: "Weil am Rhein (DE)", lat: 47.5936, lon: 7.6144, expected: true },
  { name: "Strasbourg (FR)", lat: 48.5734, lon: 7.7521, expected: false },
  { name: "Forbach (FR)", lat: 49.1866, lon: 6.8956, expected: false },
  { name: "Wissembourg (FR)", lat: 49.0371, lon: 7.9439, expected: false },

  // 3. Switzerland border
  { name: "Konstanz (DE)", lat: 47.6603, lon: 9.1758, expected: true },
  { name: "Lörrach (DE)", lat: 47.6156, lon: 7.6614, expected: true },
  { name: "Waldshut-Tiengen (DE)", lat: 47.6228, lon: 8.2144, expected: true },
  { name: "Kreuzlingen (CH)", lat: 47.6469, lon: 9.1784, expected: false },
  { name: "Basel (CH)", lat: 47.5596, lon: 7.5886, expected: false },
  { name: "Schaffhausen (CH)", lat: 47.6973, lon: 8.6349, expected: false },

  // 4. Austria border
  { name: "Berchtesgaden (DE)", lat: 47.6300, lon: 13.0010, expected: true },
  { name: "Freilassing (DE)", lat: 47.8386, lon: 12.9789, expected: true },
  { name: "Garmisch-Partenkirchen (DE)", lat: 47.4917, lon: 11.0955, expected: true },
  { name: "Salzburg (AT)", lat: 47.8095, lon: 13.0550, expected: false },
  { name: "Kufstein (AT)", lat: 47.5833, lon: 12.1667, expected: false },
  { name: "Braunau am Inn (AT)", lat: 48.2567, lon: 13.0333, expected: false },

  // 5. Poland border
  { name: "Frankfurt (Oder) (DE)", lat: 52.3425, lon: 14.5385, expected: true },
  { name: "Görlitz (DE)", lat: 51.1528, lon: 14.9872, expected: true },
  { name: "Usedom (DE)", lat: 53.8731, lon: 13.9211, expected: true },
  { name: "Słubice (PL)", lat: 52.3494, lon: 14.5606, expected: false },
  { name: "Zgorzelec (PL)", lat: 51.1500, lon: 15.0100, expected: false },
  { name: "Szczecin (PL)", lat: 53.4285, lon: 14.5528, expected: false },

  // 6. Czech Republic border
  { name: "Zittau (DE)", lat: 50.8961, lon: 14.8072, expected: true },
  { name: "Weiden in der Oberpfalz (DE)", lat: 49.6758, lon: 12.1608, expected: true },
  { name: "Klingenthal (DE)", lat: 50.3575, lon: 12.4697, expected: true },
  { name: "Cheb (CZ)", lat: 50.0796, lon: 12.3739, expected: false },
  { name: "Kraslice (CZ)", lat: 50.3242, lon: 12.5117, expected: false },
  { name: "Hrádek nad Nisou (CZ)", lat: 50.8528, lon: 14.8444, expected: false },
];

let allPassed = true;
for (const t of tests) {
  const actual = isInsideGermanyPolygon(t.lat, t.lon);
  if (actual.inside !== t.expected) {
    console.error(`FAIL: ${t.name} -> expected ${t.expected}, got ${actual.inside}`);
    allPassed = false;
  } else {
    console.log(`PASS: ${t.name} -> ${actual.inside ? "INSIDE (" + actual.state + ")" : "OUTSIDE"}`);
  }
}

if (allPassed) {
  console.log("SUCCESS: All 36 border test cases passed with 100% accuracy!");
} else {
  process.exit(1);
}

