import { describe, it, expect } from "vitest";
import {
  getProviderAdapter,
  listBusinessAdapters,
  listProjectAdapters,
} from "../../src/modules/sources/adapters";

describe("V2 Provider Adapters Unit Tests", () => {
  it("registers canonical business and project adapters", () => {
    const bizAdapters = listBusinessAdapters();
    const prjAdapters = listProjectAdapters();

    expect(bizAdapters.length).toBeGreaterThanOrEqual(3);
    expect(prjAdapters.length).toBeGreaterThanOrEqual(3);

    expect(getProviderAdapter("BIZ-F01")).toBeDefined();
    expect(getProviderAdapter("BIZ-F02")).toBeDefined();
    expect(getProviderAdapter("BIZ-F04")).toBeDefined();
    expect(getProviderAdapter("PRJ-F02")).toBeDefined();
    expect(getProviderAdapter("PRJ-F04")).toBeDefined();
    expect(getProviderAdapter("PRJ-F05")).toBeDefined();
    expect(getProviderAdapter("FIXTURE-BIZ")).toBeDefined();
    expect(getProviderAdapter("FIXTURE-PRJ")).toBeDefined();
  });

  it("fixture adapters return normalized deterministic test data offline", async () => {
    const bizFixture = getProviderAdapter("FIXTURE-BIZ");
    expect(bizFixture).toBeDefined();

    const bizResults = await (bizFixture as any).search({ city: "Berlin" });
    expect(bizResults.length).toBeGreaterThan(0);
    expect(bizResults[0].sourceId).toBe("FIXTURE-BIZ");
    expect(bizResults[0].name).toBeDefined();

    const prjFixture = getProviderAdapter("FIXTURE-PRJ");
    expect(prjFixture).toBeDefined();

    const prjResults = await (prjFixture as any).search({});
    expect(prjResults.length).toBeGreaterThan(0);
    expect(prjResults[0].sourceId).toBe("FIXTURE-PRJ");
    expect(prjResults[0].title).toBeDefined();
    expect(prjResults[0].requiredSkills.length).toBeGreaterThan(0);
  });

  it("adapter health check methods return structured health result", async () => {
    const bizFixture = getProviderAdapter("FIXTURE-BIZ");
    const health = await bizFixture!.testConnection();

    expect(health.sourceId).toBe("FIXTURE-BIZ");
    expect(health.status).toBe("HEALTHY");
    expect(health.testedAt).toBeInstanceOf(Date);
  });
});

