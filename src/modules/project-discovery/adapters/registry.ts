import { ProjectSourceAdapter } from "../domain/types";
import { RemotiveProjectAdapter } from "./remotive.adapter";
import { ArbeitnowProjectAdapter } from "./arbeitnow.adapter";
import { UpworkRssAdapter } from "./upwork-rss.adapter";
import { CraigslistGigAdapter } from "./craigslist.adapter";
import { RedditOpportunityAdapter } from "./reddit.adapter";
import { HackerNewsWhoIsHiringAdapter } from "./hacker-news.adapter";
import { TedProcurementAdapter } from "./ted-procurement.adapter";
import { FreelancerProjectAdapter } from "./freelancer.adapter";
import { WorkingNomadsProjectAdapter } from "./working-nomads.adapter";
import { WeWorkRemotelyProjectAdapter } from "./we-work-remotely.adapter";
import { DivarProjectAdapter } from "./divar.adapter";
import { KarlancerTelegramAdapter } from "./karlancer-telegram.adapter";
import { RemoteOKProjectAdapter } from "./remoteok.adapter";
import { SocialWebRadarAdapter } from "./social-web-radar.adapter";
import { MastodonProjectAdapter } from "./mastodon.adapter";
import { PonishaTelegramAdapter } from "./ponisha-telegram.adapter";
import { SahibindenProjectAdapter } from "./sahibinden.adapter";
import prisma from "@/lib/db/prisma";
import logger from "@/lib/logger";

class ProjectSourceRegistry {
  private adapters = new Map<string, ProjectSourceAdapter>();

  constructor() {
    this.registerDefaults();
  }

  private registerDefaults() {
    // 1. Priority 1: Iranian project & freelance sources (Divar, Ponisha, Karlancer)
    this.register(new DivarProjectAdapter());
    this.register(new PonishaTelegramAdapter());
    this.register(new KarlancerTelegramAdapter());

    // 2. Priority 2: Turkey & Sahibinden (https://secure.sahibinden.com/)
    this.register(new SahibindenProjectAdapter());

    // 3. Priority 3 & 4: Multi-Engine Radar, Regional & International Sources
    this.register(new SocialWebRadarAdapter());
    this.register(new RemoteOKProjectAdapter());
    this.register(new FreelancerProjectAdapter());
    this.register(new UpworkRssAdapter());
    this.register(new CraigslistGigAdapter());
    this.register(new RedditOpportunityAdapter());
    this.register(new HackerNewsWhoIsHiringAdapter());
    this.register(new TedProcurementAdapter());
    this.register(new WorkingNomadsProjectAdapter());
    this.register(new WeWorkRemotelyProjectAdapter());
    this.register(new RemotiveProjectAdapter());
    this.register(new ArbeitnowProjectAdapter());
    this.register(new MastodonProjectAdapter());
  }

  register(adapter: ProjectSourceAdapter) {
    this.adapters.set(adapter.sourceKey, adapter);
    logger.info(`[ProjectSourceRegistry] Registered adapter: ${adapter.sourceKey} (${adapter.sourceName})`);
  }

  unregister(sourceKey: string) {
    this.adapters.delete(sourceKey);
    logger.info(`[ProjectSourceRegistry] Unregistered adapter: ${sourceKey}`);
  }

  get(sourceKey: string): ProjectSourceAdapter | undefined {
    return this.adapters.get(sourceKey);
  }

  getAll(): ProjectSourceAdapter[] {
    return Array.from(this.adapters.values());
  }

  has(sourceKey: string): boolean {
    return this.adapters.has(sourceKey);
  }

  /**
   * Synchronize all registered adapters with the database SourceMonitoringConfig table.
   * This guarantees persistence of intervals, cursors, and backoffs without hardcoded DB rows.
   */
  async syncDatabaseConfigs(): Promise<number> {
    let synced = 0;
    for (const adapter of this.adapters.values()) {
      try {
        await prisma.sourceMonitoringConfig.upsert({
          where: { sourceKey: adapter.sourceKey },
          create: {
            sourceKey: adapter.sourceKey,
            sourceName: adapter.sourceName,
            category: adapter.category,
            countryCoverage: adapter.capabilities.countryCoverage,
            languageCoverage: adapter.capabilities.supportedLanguages,
            accessMethod: adapter.capabilities.accessMethod,
            pollIntervalSeconds: adapter.capabilities.recommendedPollIntervalSeconds,
            rateLimitRpm: adapter.capabilities.rateLimitRpm,
            enabled: adapter.sourceKey !== "mock-project-source" && adapter.sourceKey !== "arbeitnow-projects", // mock and corporate job boards disabled in project discovery
            healthStatus: "HEALTHY",
          },
          update: {
            sourceName: adapter.sourceName,
            category: adapter.category,
            countryCoverage: adapter.capabilities.countryCoverage,
            languageCoverage: adapter.capabilities.supportedLanguages,
            accessMethod: adapter.capabilities.accessMethod,
          },
        });
        synced++;
      } catch (err: any) {
        logger.error(`[ProjectSourceRegistry] Failed syncing DB config for ${adapter.sourceKey}: ${err.message}`);
      }
    }
    return synced;
  }
}

export const projectSourceRegistry = new ProjectSourceRegistry();
export default projectSourceRegistry;

