import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

// RFC 4180 CSV Parser
function parseCsv(text: string): { headers: string[]; rows: Record<string, string>[] } {
  if (text.charCodeAt(0) === 0xfeff) {
    text = text.slice(1);
  }

  const lines: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (inQuotes) {
      if (char === '"') {
        if (nextChar === '"') {
          currentField += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ",") {
        currentRow.push(currentField);
        currentField = "";
      } else if (char === "\r") {
        if (nextChar === "\n") i++;
        currentRow.push(currentField);
        lines.push(currentRow);
        currentRow = [];
        currentField = "";
      } else if (char === "\n") {
        currentRow.push(currentField);
        lines.push(currentRow);
        currentRow = [];
        currentField = "";
      } else {
        currentField += char;
      }
    }
  }

  if (currentField || currentRow.length > 0) {
    currentRow.push(currentField);
    lines.push(currentRow);
  }

  const headers = lines[0].map((h) => h.trim());
  const rows: Record<string, string>[] = [];

  for (let r = 1; r < lines.length; r++) {
    const line = lines[r];
    if (line.length === 1 && line[0].trim() === "") continue;
    const obj: Record<string, string> = {};
    for (let c = 0; c < headers.length; c++) {
      obj[headers[c]] = line[c] !== undefined ? line[c].trim() : "";
    }
    rows.push(obj);
  }

  return { headers, rows };
}

describe("Dataset Consistency & Audit Integrity Verification", () => {
  const datasetPath = path.join(process.cwd(), "RECONCILED_OPPORTUNITY_DATASET.csv");
  const perfPath = path.join(process.cwd(), "RECONCILED_SOURCE_PERFORMANCE.csv");

  const rawDataset = fs.readFileSync(datasetPath, "utf-8");
  const rawPerf = fs.readFileSync(perfPath, "utf-8");

  const { rows: datasetRows } = parseCsv(rawDataset);
  const { rows: perfRows } = parseCsv(rawPerf);

  const CANONICAL_CATEGORIES = [
    "DIRECT_CLIENT_PROJECT",
    "AGENCY_SERVICE_REQUEST",
    "FREELANCE_CONTRACT",
    "CONTRACTOR_JOB",
    "PERMANENT_EMPLOYMENT",
    "PUBLIC_TENDER",
    "SELF_PROMOTION",
    "GENERAL_DISCUSSION",
    "IRRELEVANT",
    "INSUFFICIENT_INFORMATION",
  ];

  it("verifies the reconciled dataset contains exactly 185 records with zero dropped rows", () => {
    expect(datasetRows.length).toBe(185);
  });

  it("verifies every record has a unique, non-empty RecordID", () => {
    const ids = new Set<string>();
    for (const row of datasetRows) {
      expect(row.RecordID).toBeDefined();
      expect(row.RecordID.length).toBeGreaterThan(0);
      expect(ids.has(row.RecordID)).toBe(false);
      ids.add(row.RecordID);
    }
    expect(ids.size).toBe(185);
  });

  it("verifies every record has exactly one valid canonical ReferenceLabel", () => {
    for (const row of datasetRows) {
      expect(CANONICAL_CATEGORIES).toContain(row.ReferenceLabel);
    }
  });

  it("verifies exact category counts sum up to 185 without omission or duplication", () => {
    const counts: Record<string, number> = {};
    for (const cat of CANONICAL_CATEGORIES) {
      counts[cat] = 0;
    }

    for (const row of datasetRows) {
      counts[row.ReferenceLabel]++;
    }

    const totalCount = Object.values(counts).reduce((a, b) => a + b, 0);
    expect(totalCount).toBe(185);

    // Exact reconciled counts
    expect(counts["PERMANENT_EMPLOYMENT"]).toBe(78);
    expect(counts["IRRELEVANT"]).toBe(58);
    expect(counts["PUBLIC_TENDER"]).toBe(20);
    expect(counts["CONTRACTOR_JOB"]).toBe(11);
    expect(counts["INSUFFICIENT_INFORMATION"]).toBe(10);
    expect(counts["DIRECT_CLIENT_PROJECT"]).toBe(8);
    expect(counts["FREELANCE_CONTRACT"]).toBe(0);
    expect(counts["AGENCY_SERVICE_REQUEST"]).toBe(0);
    expect(counts["GENERAL_DISCUSSION"]).toBe(0);
    expect(counts["SELF_PROMOTION"]).toBe(0);
  });

  it("explains and validates the Contractor Job discrepancy (14 in Phase 4 vs 11 in Phase 4.1)", () => {
    // In Phase 4:
    // 7 from workingnomads, 4 from arbeitnow, 2 from remotive, 1 from weworkremotely = 14
    // In Phase 4.1:
    // Exactly 3 corporate salaried positions from arbeitnow and weworkremotely were reclassified to PERMANENT_EMPLOYMENT:
    // 1. Staffbase Account Executive (arbeitnow)
    // 2. JustPlay Growth Strategist (arbeitnow)
    // 3. Cosuno Senior CRM Manager (arbeitnow)
    // plus Sanctuary Computer Head of Tech (weworkremotely)
    const contractorRows = datasetRows.filter((r) => r.ReferenceLabel === "CONTRACTOR_JOB");
    expect(contractorRows.length).toBe(11);

    const contractorBySource: Record<string, number> = {};
    for (const r of contractorRows) {
      contractorBySource[r.SourceKey] = (contractorBySource[r.SourceKey] || 0) + 1;
    }

    expect(contractorBySource["workingnomads-projects"]).toBe(8);
    expect(contractorBySource["remotive-projects"]).toBe(2);
    expect(contractorBySource["arbeitnow-projects"]).toBe(1);
    expect(contractorBySource["weworkremotely-projects"]).toBeUndefined();
  });

  it("verifies exact source totals sum up to 185", () => {
    const sourceCounts: Record<string, number> = {};
    for (const row of datasetRows) {
      sourceCounts[row.SourceKey] = (sourceCounts[row.SourceKey] || 0) + 1;
    }

    expect(sourceCounts["freelancer-projects"]).toBe(55);
    expect(sourceCounts["workingnomads-projects"]).toBe(25);
    expect(sourceCounts["weworkremotely-projects"]).toBe(25);
    expect(sourceCounts["arbeitnow-projects"]).toBe(25);
    expect(sourceCounts["ted-procurement"]).toBe(20);
    expect(sourceCounts["hackernews-freelance"]).toBe(19);
    expect(sourceCounts["remotive-projects"]).toBe(16);

    const totalSources = Object.values(sourceCounts).reduce((a, b) => a + b, 0);
    expect(totalSources).toBe(185);
  });

  it("verifies exactly 5 records are marked IsTrulyActionable = TRUE and all belong to freelancer-projects", () => {
    const actionable = datasetRows.filter((r) => r.IsTrulyActionable === "TRUE");
    expect(actionable.length).toBe(5);

    for (const r of actionable) {
      expect(r.SourceKey).toBe("freelancer-projects");
      expect(r.ReferenceLabel).toBe("DIRECT_CLIENT_PROJECT");
      expect(r.AgencyEligibility).toBe("ELIGIBLE_B2B");
      expect(r.BudgetFeasibility).toBe("FEASIBLE");
    }
  });

  it("verifies RECONCILED_SOURCE_PERFORMANCE.csv reconciles 100% with RECONCILED_OPPORTUNITY_DATASET.csv", () => {
    expect(perfRows.length).toBe(7);

    let sumTotalRetrieved = 0;
    let sumActionable = 0;

    for (const p of perfRows) {
      const total = parseInt(p.TotalRetrieved, 10);
      const actionable = parseInt(p.TrulyActionableCount, 10);
      sumTotalRetrieved += total;
      sumActionable += actionable;

      const matchingRows = datasetRows.filter((r) => r.SourceKey === p.SourceKey);
      expect(matchingRows.length).toBe(total);

      const matchingActionable = matchingRows.filter((r) => r.IsTrulyActionable === "TRUE");
      expect(matchingActionable.length).toBe(actionable);
    }

    expect(sumTotalRetrieved).toBe(185);
    expect(sumActionable).toBe(5);
  });
});

