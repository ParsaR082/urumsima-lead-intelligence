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
import { MASTER_SOURCES_CATALOG } from "../catalog/master-sources-catalog";
import { CatalogSourceAdapter } from "./catalog-source.adapter";
import prisma from "@/lib/db/prisma";
import logger from "@/lib/logger";

class ProjectSourceRegistry {
  private adapters = new Map<string, ProjectSourceAdapter>();

  constructor() {
    this.registerDefaults();
  }

  private registerDefaults() {
    // 1. Priority 1: Iranian project & freelance sources (Divar, Ponisha, Karlancer)
    this.registerSilent(new DivarProjectAdapter());
    this.registerSilent(new PonishaTelegramAdapter());
    this.registerSilent(new KarlancerTelegramAdapter());

    // 2. Priority 2: Turkey & Sahibinden (https://secure.sahibinden.com/)
    this.registerSilent(new SahibindenProjectAdapter());

    // 3. Priority 3 & 4: Multi-Engine Radar, Regional & International Sources
    this.registerSilent(new SocialWebRadarAdapter());
    this.registerSilent(new RemoteOKProjectAdapter());
    this.registerSilent(new FreelancerProjectAdapter());
    this.registerSilent(new UpworkRssAdapter());
    this.registerSilent(new CraigslistGigAdapter());
    this.registerSilent(new RedditOpportunityAdapter());
    this.registerSilent(new HackerNewsWhoIsHiringAdapter());
    this.registerSilent(new TedProcurementAdapter());
    this.registerSilent(new WorkingNomadsProjectAdapter());
    this.registerSilent(new WeWorkRemotelyProjectAdapter());
    this.registerSilent(new RemotiveProjectAdapter());
    this.registerSilent(new ArbeitnowProjectAdapter());
    this.registerSilent(new MastodonProjectAdapter());

    // 4. Register all 426 master catalog platforms and communities across 23 categories
    for (const def of MASTER_SOURCES_CATALOG) {
      this.registerSilent(new CatalogSourceAdapter(def));
    }

    logger.info(`[ProjectSourceRegistry] Registered ${this.adapters.size} total adapters (including ${MASTER_SOURCES_CATALOG.length} master catalog platforms across 23 categories).`);
  }

  private registerSilent(adapter: ProjectSourceAdapter) {
    this.adapters.set(adapter.sourceKey, adapter);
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
   * Uses high-efficiency bulk creation for new sources and preserves existing config states.
   */
  async syncDatabaseConfigs(): Promise<number> {
    let synced = 0;
    try {
      const existing = await prisma.sourceMonitoringConfig.findMany({
        select: { sourceKey: true },
      });
      const existingSet = new Set(existing.map((e) => e.sourceKey));

      const toCreate: any[] = [];
      for (const adapter of this.adapters.values()) {
        if (!existingSet.has(adapter.sourceKey)) {
          const isCatalog = adapter instanceof CatalogSourceAdapter;
          const payload = isCatalog
            ? {
                canonicalUrl: (adapter as CatalogSourceAdapter).definition.canonicalUrl,
                domain: (adapter as CatalogSourceAdapter).definition.domain,
                categoryNumber: (adapter as CatalogSourceAdapter).definition.categoryNumber,
                categoryName: (adapter as CatalogSourceAdapter).definition.categoryName,
                searchQuery: (adapter as CatalogSourceAdapter).definition.searchQuery,
              }
            : {};

          toCreate.push({
            sourceKey: adapter.sourceKey,
            sourceName: adapter.sourceName,
            category: adapter.category,
            countryCoverage: adapter.capabilities.countryCoverage,
            languageCoverage: adapter.capabilities.supportedLanguages,
            accessMethod: adapter.capabilities.accessMethod,
            pollIntervalSeconds: adapter.capabilities.recommendedPollIntervalSeconds,
            rateLimitRpm: adapter.capabilities.rateLimitRpm,
            enabled: adapter.sourceKey !== "mock-project-source" && adapter.sourceKey !== "arbeitnow-projects",
            healthStatus: "HEALTHY",
            configPayload: payload,
          });
        }
      }

      if (toCreate.length > 0) {
        await prisma.sourceMonitoringConfig.createMany({
          data: toCreate,
          skipDuplicates: true,
        });
        logger.info(`[ProjectSourceRegistry] Bulk inserted ${toCreate.length} new source configurations into database.`);
        synced += toCreate.length;
      }
      synced += existingSet.size;
    } catch (err: any) {
      logger.error(`[ProjectSourceRegistry] Failed syncing DB configs: ${err.message}`);
    }
    return synced;
  }
}

export const projectSourceRegistry = new ProjectSourceRegistry();
export default projectSourceRegistry;
