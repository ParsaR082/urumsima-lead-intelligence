import { describe, it, expect, beforeEach } from "vitest";
import { MockProjectSourceAdapter } from "@/modules/project-discovery/adapters/mock-project.adapter";
import { RemotiveProjectAdapter } from "@/modules/project-discovery/adapters/remotive.adapter";
import { ArbeitnowProjectAdapter } from "@/modules/project-discovery/adapters/arbeitnow.adapter";
import { UpworkRssAdapter } from "@/modules/project-discovery/adapters/upwork-rss.adapter";
import { CraigslistGigAdapter } from "@/modules/project-discovery/adapters/craigslist.adapter";
import { RedditOpportunityAdapter } from "@/modules/project-discovery/adapters/reddit.adapter";
import { HackerNewsWhoIsHiringAdapter } from "@/modules/project-discovery/adapters/hacker-news.adapter";
import { TedProcurementAdapter } from "@/modules/project-discovery/adapters/ted-procurement.adapter";
import { FreelancerProjectAdapter } from "@/modules/project-discovery/adapters/freelancer.adapter";
import { WorkingNomadsProjectAdapter } from "@/modules/project-discovery/adapters/working-nomads.adapter";
import { WeWorkRemotelyProjectAdapter } from "@/modules/project-discovery/adapters/we-work-remotely.adapter";
import { projectSourceRegistry } from "@/modules/project-discovery/adapters/registry";

describe("Global Opportunity Monitoring Engine - Source Adapters", () => {
  it("registers all default adapters in registry", () => {
    const all = projectSourceRegistry.getAll();
    expect(all.length).toBeGreaterThanOrEqual(11);

    expect(projectSourceRegistry.has("remotive-projects")).toBe(true);
    expect(projectSourceRegistry.has("arbeitnow-projects")).toBe(true);
    expect(projectSourceRegistry.has("upwork-feed")).toBe(true);
    expect(projectSourceRegistry.has("craigslist-gigs")).toBe(true);
    expect(projectSourceRegistry.has("reddit-opportunities")).toBe(true);
    expect(projectSourceRegistry.has("hackernews-freelance")).toBe(true);
    expect(projectSourceRegistry.has("ted-procurement")).toBe(true);
    expect(projectSourceRegistry.has("freelancer-projects")).toBe(true);
    expect(projectSourceRegistry.has("workingnomads-projects")).toBe(true);
    expect(projectSourceRegistry.has("weworkremotely-projects")).toBe(true);
    expect(projectSourceRegistry.has("mock-project-source")).toBe(true);
  });

  it("verifies adapter capabilities and configuration validation", async () => {
    const mock = new MockProjectSourceAdapter();
    const val = await mock.validateConfiguration();
    expect(val.isValid).toBe(true);

    const health = await mock.checkHealth();
    expect(health.status).toBe("HEALTHY");
  });

  it("handles mock adapter health failure correctly", async () => {
    const mock = new MockProjectSourceAdapter({ failHealthCheck: true, failMessage: "Server down" });
    const health = await mock.checkHealth();
    expect(health.status).toBe("ERROR");
    expect(health.message).toBe("Server down");
  });

  it("fetches and normalizes mock project listings", async () => {
    const mock = new MockProjectSourceAdapter();
    const fetchRes = await mock.fetchLatest({ limit: 5 });

    expect(fetchRes.fetchedCount).toBe(5);
    expect(fetchRes.listings.length).toBe(5);

    const firstRaw = fetchRes.listings[0];
    expect(firstRaw.sourceKey).toBe("mock-project-source");
    expect(firstRaw.originalTitle).toBeDefined();

    const normalized = await mock.normalizeListing(firstRaw);
    expect(normalized.sourceKey).toBe("mock-project-source");
    expect(normalized.originalTitle).toBe(firstRaw.originalTitle);
    expect(normalized.isEmploymentSignal).toBe(false);
    expect(normalized.budgetCurrency).toBeDefined();
  });

  it("normalizes Remotive salary string into min and max budget", async () => {
    const adapter = new RemotiveProjectAdapter();
    const raw = {
      sourceKey: "remotive-projects",
      externalId: "rem-101",
      originalUrl: "https://remotive.com/jobs/101",
      originalTitle: "Senior Fullstack Developer (Contract)",
      budgetRaw: "$5,000 - $8,000 / month",
      rawMetadata: { jobType: "contract", tags: ["React", "Node.js"] },
    };

    const norm = await adapter.normalizeListing(raw);
    expect(norm.isEmploymentSignal).toBe(false);
    expect(norm.budgetMin).toBe(5000);
    expect(norm.budgetMax).toBe(8000);
    expect(norm.budgetCurrency).toBe("USD");
    expect(norm.requiredSkills).toContain("React");
  });

  it("classifies Remotive permanent job as employment signal", async () => {
    const adapter = new RemotiveProjectAdapter();
    const raw = {
      sourceKey: "remotive-projects",
      externalId: "rem-102",
      originalUrl: "https://remotive.com/jobs/102",
      originalTitle: "Full-Time Backend Engineer",
      budgetRaw: "$120,000 / year",
      rawMetadata: { jobType: "full_time" },
    };

    const norm = await adapter.normalizeListing(raw);
    expect(norm.isEmploymentSignal).toBe(true);
  });

  it("normalizes Freelancer.com project with budget and skills", async () => {
    const adapter = new FreelancerProjectAdapter();
    const raw = {
      sourceKey: "freelancer-projects",
      externalId: "fl-99901",
      originalUrl: "https://www.freelancer.com/projects/website-redesign-law-firm",
      originalTitle: "WordPress Website Redesign for Law Firm",
      originalDescription: "We need an expert to redesign our existing WordPress website with responsive layout.",
      budgetRaw: "$ 500 - 1500 (fixed price)",
      clientRaw: { ownerId: 123456, companyName: "Freelancer Client #123456" },
      rawMetadata: {
        projectType: "fixed",
        currencyCode: "USD",
        budgetMin: 500,
        budgetMax: 1500,
        skills: ["WordPress", "PHP", "CSS", "Web Design"],
      },
    };

    const norm = await adapter.normalizeListing(raw);
    expect(norm.sourceKey).toBe("freelancer-projects");
    expect(norm.isEmploymentSignal).toBe(false);
    expect(norm.budgetType).toBe("RANGE");
    expect(norm.budgetMin).toBe(500);
    expect(norm.budgetMax).toBe(1500);
    expect(norm.budgetCurrency).toBe("USD");
    expect(norm.requiredSkills).toContain("WordPress");
    expect(norm.clientDisplayName).toBe("Freelancer Client #123456");
  });

  it("normalizes Working Nomads and WeWorkRemotely contract opportunities", async () => {
    const wnAdapter = new WorkingNomadsProjectAdapter();
    const wnRaw = {
      sourceKey: "workingnomads-projects",
      externalId: "wn-555",
      originalUrl: "https://www.workingnomads.com/jobs?job_id=555",
      originalTitle: "React/Next.js Frontend Consultant (Contract)",
      originalDescription: "Looking for an experienced contractor for 3-month project.",
      clientRaw: { companyName: "Fintech Lab" },
      rawMetadata: { categoryName: "Development", tags: ["React", "TypeScript"] },
    };

    const wnNorm = await wnAdapter.normalizeListing(wnRaw);
    expect(wnNorm.isEmploymentSignal).toBe(false);
    expect(wnNorm.requiredSkills).toContain("React");
    expect(wnNorm.clientDisplayName).toBe("Fintech Lab");

    const wwrAdapter = new WeWorkRemotelyProjectAdapter();
    const wwrRaw = {
      sourceKey: "weworkremotely-projects",
      externalId: "wwr-777",
      originalUrl: "https://weworkremotely.com/jobs/777",
      originalTitle: "Mobile App Developer (Freelance / Hourly)",
      originalDescription: "Hourly freelance contract for Flutter developer.",
      clientRaw: { companyName: "MobileWorks" },
    };

    const wwrNorm = await wwrAdapter.normalizeListing(wwrRaw);
    expect(wwrNorm.isEmploymentSignal).toBe(false);
    expect(wwrNorm.clientDisplayName).toBe("MobileWorks");
  });
});

