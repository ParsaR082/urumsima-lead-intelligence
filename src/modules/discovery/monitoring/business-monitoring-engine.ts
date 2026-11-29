import logger from "@/lib/logger";
import { getRedisClient } from "@/lib/redis/client";
import { ingestBusinessLead } from "@/modules/opportunity/ingestion-service";
import { NormalizedBusinessResult } from "@/modules/sources/types";
import { analyzeOpportunityWithGemini } from "@/modules/ai-scoring/gemini-service";
import { whatsappClient } from "@/modules/project-discovery/notifications/whatsapp-client";
import { calculateTehranReportWindow } from "@/modules/project-discovery/reports/report-window";
import { businessDailyReportService } from "../reports/business-daily-report-service";
import { isCountryExcluded, EXCLUDED_COUNTRY_CODES } from "@/lib/constants/geo-blacklist";
import prisma from "@/lib/db/prisma";

export interface CountryCatalogItem {
  code: string;
  name: string;
  nameFa: string;
  cities: string[];
}

export const TARGET_COUNTRY_CATALOG: Record<string, CountryCatalogItem> = {
  DE: {
    code: "DE",
    name: "Germany",
    nameFa: "آلمان",
    cities: [
      "Berlin",
      "Hamburg",
      "München",
      "Köln",
      "Frankfurt am Main",
      "Stuttgart",
      "Düsseldorf",
      "Leipzig",
      "Dortmund",
      "Essen",
      "Bremen",
      "Dresden",
      "Hannover",
      "Nürnberg",
      "Duisburg",
      "Bochum",
      "Wuppertal",
      "Bielefeld",
      "Bonn",
      "Münster",
      "Karlsruhe",
      "Mannheim",
      "Augsburg",
      "Wiesbaden",
      "Gelsenkirchen",
      "Mönchengladbach",
      "Braunschweig",
      "Chemnitz",
      "Kiel",
      "Aachen",
      "Halle",
      "Magdeburg",
      "Freiburg im Breisgau",
      "Krefeld",
      "Lübeck",
      "Oberhausen",
      "Erfurt",
      "Mainz",
      "Rostock",
      "Kassel",
      "Hagen",
      "Saarbrücken",
      "Potsdam",
      "Ludwigshafen",
      "Oldenburg",
      "Osnabrück",
      "Leverkusen",
      "Heidelberg",
      "Darmstadt",
      "Regensburg",
      "Ingolstadt",
      "Würzburg",
      "Wolfsburg",
      "Ulm",
      "Heilbronn",
      "Pforzheim",
      "Göttingen",
    ],
  },
  AE: {
    code: "AE",
    name: "United Arab Emirates",
    nameFa: "امارات متحده عربی",
    cities: [
      "Dubai",
      "Abu Dhabi",
      "Sharjah",
      "Ajman",
      "Ras Al Khaimah",
      "Fujairah",
      "Al Ain",
      "Umm Al Quwain",
    ],
  },
  GB: {
    code: "GB",
    name: "United Kingdom",
    nameFa: "انگلستان",
    cities: [
      "London",
      "Manchester",
      "Birmingham",
      "Leeds",
      "Glasgow",
      "Edinburgh",
      "Liverpool",
      "Bristol",
      "Sheffield",
      "Newcastle upon Tyne",
      "Belfast",
      "Nottingham",
      "Southampton",
      "Leicester",
      "Cardiff",
      "Coventry",
      "Brighton",
    ],
  },
  US: {
    code: "US",
    name: "United States",
    nameFa: "ایالات متحده آمریکا",
    cities: [
      "New York",
      "Los Angeles",
      "Chicago",
      "Houston",
      "Phoenix",
      "Philadelphia",
      "San Antonio",
      "San Diego",
      "Dallas",
      "Austin",
      "San Jose",
      "San Francisco",
      "Seattle",
      "Denver",
      "Washington DC",
      "Boston",
      "Nashville",
      "Atlanta",
      "Miami",
      "Las Vegas",
      "Portland",
      "Orlando",
      "Charlotte",
    ],
  },
  CA: {
    code: "CA",
    name: "Canada",
    nameFa: "کانادا",
    cities: [
      "Toronto",
      "Vancouver",
      "Montreal",
      "Calgary",
      "Ottawa",
      "Edmonton",
      "Quebec City",
      "Winnipeg",
      "Hamilton",
      "Kitchener",
      "Victoria",
      "Halifax",
    ],
  },
  TR: {
    code: "TR",
    name: "Turkey",
    nameFa: "ترکیه",
    cities: [
      "Istanbul",
      "Ankara",
      "Izmir",
      "Bursa",
      "Antalya",
      "Adana",
      "Konya",
      "Gaziantep",
      "Kayseri",
      "Mersin",
      "Eskisehir",
    ],
  },
  IR: {
    code: "IR",
    name: "Iran",
    nameFa: "ایران",
    cities: [
      "Tehran",
      "Isfahan",
      "Mashhad",
      "Shiraz",
      "Tabriz",
      "Karaj",
      "Ahvaz",
      "Urmia",
      "Rasht",
      "Qom",
      "Kermanshah",
      "Kerman",
      "Hamedan",
      "Yazd",
      "Arak",
      "Bandar Abbas",
      "Zanjan",
      "Sanandaj",
      "Qazvin",
      "Sari",
      "Gorgan",
    ],
  },
  FR: {
    code: "FR",
    name: "France",
    nameFa: "فرانسه",
    cities: [
      "Paris",
      "Lyon",
      "Marseille",
      "Toulouse",
      "Nice",
      "Nantes",
      "Strasbourg",
      "Montpellier",
      "Bordeaux",
      "Lille",
    ],
  },
  AU: {
    code: "AU",
    name: "Australia",
    nameFa: "استرالیا",
    cities: [
      "Sydney",
      "Melbourne",
      "Brisbane",
      "Perth",
      "Adelaide",
      "Gold Coast",
      "Canberra",
    ],
  },
  RU: {
    code: "RU",
    name: "Russia",
    nameFa: "روسیه",
    cities: [
      "Moscow",
      "Saint Petersburg",
      "Novosibirsk",
      "Yekaterinburg",
      "Kazan",
      "Nizhny Novgorod",
      "Chelyabinsk",
      "Samara",
      "Omsk",
      "Rostov-on-Don",
      "Ufa",
      "Krasnoyarsk",
      "Voronezh",
      "Perm",
      "Volgograd",
      "Krasnodar",
      "Saratov",
      "Tyumen",
      "Tolyatti",
      "Barnaul",
      "Izhevsk",
      "Sochi",
      "Vladivostok",
    ],
  },
  IT: {
    code: "IT",
    name: "Italy",
    nameFa: "ایتالیا",
    cities: [
      "Rome",
      "Milan",
      "Naples",
      "Turin",
      "Palermo",
      "Genoa",
      "Bologna",
      "Florence",
      "Bari",
      "Catania",
      "Verona",
      "Venice",
    ],
  },
  ES: {
    code: "ES",
    name: "Spain",
    nameFa: "اسپانیا",
    cities: [
      "Madrid",
      "Barcelona",
      "Valencia",
      "Seville",
      "Zaragoza",
      "Malaga",
      "Murcia",
      "Palma",
      "Bilbao",
      "Alicante",
      "Cordoba",
      "Granada",
    ],
  },
  NL: {
    code: "NL",
    name: "Netherlands",
    nameFa: "هلند",
    cities: [
      "Amsterdam",
      "Rotterdam",
      "The Hague",
      "Utrecht",
      "Eindhoven",
      "Tilburg",
      "Groningen",
      "Almere",
      "Breda",
      "Nijmegen",
    ],
  },
  CH: {
    code: "CH",
    name: "Switzerland",
    nameFa: "سوئیس",
    cities: [
      "Zurich",
      "Geneva",
      "Basel",
      "Lausanne",
      "Bern",
      "Winterthur",
      "Lucerne",
      "St. Gallen",
      "Lugano",
    ],
  },
  AT: {
    code: "AT",
    name: "Austria",
    nameFa: "اتریش",
    cities: ["Vienna", "Graz", "Linz", "Salzburg", "Innsbruck", "Klagenfurt"],
  },
  SE: {
    code: "SE",
    name: "Sweden",
    nameFa: "سوئد",
    cities: ["Stockholm", "Gothenburg", "Malmo", "Uppsala", "Vasteras", "Orebro", "Linkoping"],
  },
  NO: {
    code: "NO",
    name: "Norway",
    nameFa: "نروژ",
    cities: ["Oslo", "Bergen", "Trondheim", "Stavanger", "Baerum", "Kristiansand"],
  },
  DK: {
    code: "DK",
    name: "Denmark",
    nameFa: "دانمارک",
    cities: ["Copenhagen", "Aarhus", "Odense", "Aalborg", "Esbjerg"],
  },
  FI: {
    code: "FI",
    name: "Finland",
    nameFa: "فنلاند",
    cities: ["Helsinki", "Espoo", "Tampere", "Vantaa", "Oulu", "Turku"],
  },
  BE: {
    code: "BE",
    name: "Belgium",
    nameFa: "بلژیک",
    cities: ["Brussels", "Antwerp", "Ghent", "Charleroi", "Liege", "Bruges", "Namur"],
  },
  PL: {
    code: "PL",
    name: "Poland",
    nameFa: "لهستان",
    cities: ["Warsaw", "Krakow", "Lodz", "Wroclaw", "Poznan", "Gdansk", "Szczecin", "Lublin"],
  },
  PT: {
    code: "PT",
    name: "Portugal",
    nameFa: "پرتغال",
    cities: ["Lisbon", "Porto", "Vila Nova de Gaia", "Amadora", "Braga", "Coimbra", "Funchal"],
  },
  IE: {
    code: "IE",
    name: "Ireland",
    nameFa: "ایرلند",
    cities: ["Dublin", "Cork", "Limerick", "Galway", "Waterford"],
  },
  GR: {
    code: "GR",
    name: "Greece",
    nameFa: "یونان",
    cities: ["Athens", "Thessaloniki", "Patras", "Heraklion", "Larissa", "Volos"],
  },
  CZ: {
    code: "CZ",
    name: "Czechia",
    nameFa: "جمهوری چک",
    cities: ["Prague", "Brno", "Ostrava", "Plzen", "Liberec", "Olomouc"],
  },
  HU: {
    code: "HU",
    name: "Hungary",
    nameFa: "مجارستان",
    cities: ["Budapest", "Debrecen", "Szeged", "Miskolc", "Pecs", "Gyor"],
  },
  RO: {
    code: "RO",
    name: "Romania",
    nameFa: "رومانی",
    cities: ["Bucharest", "Cluj-Napoca", "Timisoara", "Iasi", "Constanta", "Craiova", "Brasov"],
  },
  BR: {
    code: "BR",
    name: "Brazil",
    nameFa: "برزیل",
    cities: [
      "Sao Paulo",
      "Rio de Janeiro",
      "Brasilia",
      "Salvador",
      "Fortaleza",
      "Belo Horizonte",
      "Manaus",
      "Curitiba",
      "Recife",
      "Porto Alegre",
      "Goiania",
      "Campinas",
    ],
  },
  MX: {
    code: "MX",
    name: "Mexico",
    nameFa: "مکزیک",
    cities: [
      "Mexico City",
      "Tijuana",
      "Guadalajara",
      "Monterrey",
      "Puebla",
      "Juarez",
      "Leon",
      "Cancun",
      "Queretaro",
      "Merida",
    ],
  },
  AR: {
    code: "AR",
    name: "Argentina",
    nameFa: "آرژانتین",
    cities: [
      "Buenos Aires",
      "Cordoba",
      "Rosario",
      "Mendoza",
      "La Plata",
      "San Miguel de Tucuman",
      "Mar del Plata",
      "Salta",
    ],
  },
  CO: {
    code: "CO",
    name: "Colombia",
    nameFa: "کلمبیا",
    cities: ["Bogota", "Medellin", "Cali", "Barranquilla", "Cartagena", "Bucaramanga", "Pereira"],
  },
  CL: {
    code: "CL",
    name: "Chile",
    nameFa: "شیلی",
    cities: ["Santiago", "Valparaiso", "Concepcion", "La Serena", "Antofagasta", "Temuco"],
  },
  PE: {
    code: "PE",
    name: "Peru",
    nameFa: "پرو",
    cities: ["Lima", "Arequipa", "Trujillo", "Chiclayo", "Piura", "Cusco"],
  },
  SA: {
    code: "SA",
    name: "Saudi Arabia",
    nameFa: "عربستان سعودی",
    cities: ["Riyadh", "Jeddah", "Mecca", "Medina", "Dammam", "Khobar", "Tabuk", "Abha"],
  },
  QA: {
    code: "QA",
    name: "Qatar",
    nameFa: "قطر",
    cities: ["Doha", "Al Rayyan", "Al Wakrah", "Al Khor"],
  },
  OM: {
    code: "OM",
    name: "Oman",
    nameFa: "عمان",
    cities: ["Muscat", "Seeb", "Salalah", "Sohar", "Nizwa"],
  },
  KW: {
    code: "KW",
    name: "Kuwait",
    nameFa: "کویت",
    cities: ["Kuwait City", "Al Ahmadi", "Hawalli", "Salmiya"],
  },
  BH: {
    code: "BH",
    name: "Bahrain",
    nameFa: "بحرین",
    cities: ["Manama", "Riffa", "Muharraq"],
  },
  KZ: {
    code: "KZ",
    name: "Kazakhstan",
    nameFa: "قزاقستان",
    cities: ["Almaty", "Astana", "Shymkent", "Karaganda", "Aktobe"],
  },
  GE: {
    code: "GE",
    name: "Georgia",
    nameFa: "گرجستان",
    cities: ["Tbilisi", "Batumi", "Kutaisi", "Rustavi"],
  },
  AM: {
    code: "AM",
    name: "Armenia",
    nameFa: "ارمنستان",
    cities: ["Yerevan", "Gyumri", "Vanadzor"],
  },
  AZ: {
    code: "AZ",
    name: "Azerbaijan",
    nameFa: "جمهوری آذربایجان",
    cities: ["Baku", "Ganja", "Sumqayit"],
  },
  NZ: {
    code: "NZ",
    name: "New Zealand",
    nameFa: "نیوزیلند",
    cities: ["Auckland", "Wellington", "Christchurch", "Hamilton", "Tauranga"],
  },
  ZA: {
    code: "ZA",
    name: "South Africa",
    nameFa: "آفریقای جنوبی",
    cities: ["Johannesburg", "Cape Town", "Durban", "Pretoria", "Port Elizabeth"],
  },
  EG: {
    code: "EG",
    name: "Egypt",
    nameFa: "مصر",
    cities: ["Cairo", "Alexandria", "Giza", "Mansoura", "Tanta"],
  },
  MA: {
    code: "MA",
    name: "Morocco",
    nameFa: "مراکش",
    cities: ["Casablanca", "Rabat", "Marrakech", "Tangier", "Fez", "Agadir"],
  },
  IQ: {
    code: "IQ",
    name: "Iraq",
    nameFa: "عراق",
    cities: [
      "Baghdad",
      "Erbil",
      "Basra",
      "Sulaymaniyah",
      "Najaf",
      "Karbala",
      "Mosul",
      "Kirkuk",
      "Duhok",
      "Nasiriyah",
    ],
  },
};

/**
 * Strict Priority Order for Global Auto-Pilot Motor A:
 * 1. Iran FIRST (All Iranian cities & businesses)
 * 2. Turkey & Sahibinden (https://secure.sahibinden.com/)
 * 3. Middle East: Iraq, UAE (Dubai/Abu Dhabi), Saudi Arabia, Qatar, Kuwait, Oman, Bahrain, Egypt, Morocco
 * 4. Rest of the world (Europe, Americas, Global)
 */
export const AUTO_PILOT_COUNTRIES = [
  // Tier 1: Iran FIRST
  "IR",
  // Tier 2: Turkey (Sahibinden / Turkish Hubs)
  "TR",
  // Tier 3: Middle East (Iraq, Dubai/UAE, Saudi Arabia, Qatar, Kuwait, Oman, Bahrain, Egypt, Morocco)
  "IQ", "AE", "SA", "QA", "KW", "OM", "BH", "EG", "MA",
  // Tier 4: Rest of the world
  "DE", "RU", "GB", "US", "CA", "FR", "IT", "ES", "NL",
  "CH", "AT", "BR", "MX", "AU", "SE", "NO", "PL", "AR",
  "CO", "NZ", "ZA", "KZ", "PT", "BE", "DK", "FI", "IE",
  "GR", "CZ", "HU", "RO", "CL", "PE", "GE", "AM", "AZ"
];

export const INDUSTRY_CATEGORIES = [
  {
    key: "all_industries",
    nameFa: "تمامی حوزه‌ها و اصناف تجاری",
    terms: ["store", "company", "boutique", "hotel", "clinic", "restaurant", "agency", "salon"],
  },
  {
    key: "medical_clinics",
    nameFa: "کلینیک‌های دندانپزشکی، پزشکی و سلامت",
    terms: ["dentist", "dental clinic", "medical center", "praxis", "clinic", "doctor"],
  },
  {
    key: "law_finance",
    nameFa: "دفاتر وکالت، حقوقی و مشاوره مالی",
    terms: ["lawyer", "law firm", "notary", "rechtsanwalt", "accounting", "consulting"],
  },
  {
    key: "architecture_construction",
    nameFa: "شرکت‌های ساختمانی، معماری و دکوراسیون",
    terms: ["architecture", "construction", "interior design", "contractor", "bauunternehmen"],
  },
  {
    key: "boutiques_fashion",
    nameFa: "فروشگاه‌های پوشاک، کیف، کفش و مد",
    terms: ["boutique", "shoes", "clothing", "fashion", "mode", "leather"],
  },
  {
    key: "hospitality_tourism",
    nameFa: "هتل‌ها، رستوران‌های لوکس و گردشگری",
    terms: ["hotel", "restaurant", "resort", "cafe", "bäckerei"],
  },
  {
    key: "industrial_manufacturing",
    nameFa: "کارخانجات، کارگاه‌ها و صنایع تولیدی",
    terms: ["factory", "manufacturer", "industrial", "workshop", "werkstatt"],
  },
  {
    key: "automotive",
    nameFa: "خودرو، نمایشگاه‌ها و خدمات تعمیرگاهی",
    terms: ["car dealer", "car repair", "autohaus", "automotive", "auto service"],
  },
  {
    key: "import_export_logistics",
    nameFa: "بازرگانی، واردات، صادرات و لجستیک",
    terms: ["import export", "trading", "logistics", "freight", "spedition"],
  },
];

export interface BusinessEngineStatus {
  isRunning: boolean;
  countryScope: string;
  countryName: string;
  currentCountry: string;
  currentCity: string;
  currentIndustry: string;
  discoveredTotal: number;
  newLeadsTotal: number;
  duplicatesTotal: number;
  citiesTraversedCount: number;
  lastTickAt: string | null;
  startedAt: string | null;
  history: Array<{
    timestamp: string;
    city: string;
    country: string;
    industry: string;
    discovered: number;
    newCount: number;
  }>;
}

const REDIS_STATE_KEY = "lead:business_engine:state";
const REDIS_HISTORY_KEY = "lead:business_engine:history";
const REDIS_CITY_COOLDOWN_PREFIX = "lead:business_engine:city_cooldown:";
const CITY_COOLDOWN_TTL_SECONDS = 7 * 24 * 3600; // 7 days (604,800 seconds)

const COMPLIANT_UA = "UrumSima-Business-Radar/2.0 (contact: info@urumsima.com)";

export class GlobalBusinessMonitoringEngine {
  private isRunning = false;
  private timer: NodeJS.Timeout | null = null;
  private countryScope = "AUTO"; // "AUTO" or specific country code like "DE", "AE"
  private industryKey = "all_industries";
  private customKeywords: string[] = [];
  private activeCampaignId: string | null = null;

  // Cursors
  private countryCursor = 0;
  private cityCursor = 0;
  private industryCursor = 0;

  // Stats
  private discoveredTotal = 0;
  private newLeadsTotal = 0;
  private duplicatesTotal = 0;
  private citiesTraversedCount = 0;
  private startedAt: Date | null = null;
  private lastTickAt: Date | null = null;
  private isProcessingTick = false;

  async initialize(): Promise<void> {
    try {
      const redis = getRedisClient();
      const saved = await redis.get(REDIS_STATE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        this.countryScope = parsed.countryScope || "AUTO";
        this.industryKey = parsed.industryKey || "all_industries";
        this.customKeywords = parsed.customKeywords || [];
        this.discoveredTotal = parsed.discoveredTotal || 0;
        this.newLeadsTotal = parsed.newLeadsTotal || 0;
        this.duplicatesTotal = parsed.duplicatesTotal || 0;
        this.citiesTraversedCount = parsed.citiesTraversedCount || 0;
        this.countryCursor = parsed.countryCursor || 0;
        this.cityCursor = parsed.cityCursor || 0;
        this.industryCursor = parsed.industryCursor || 0;
        this.activeCampaignId = parsed.activeCampaignId || null;

        if (parsed.isRunning) {
          logger.info("[BusinessEngine] Resuming previously running business discovery engine...");
          await this.start({
            countryScope: this.countryScope,
            industryKey: this.industryKey,
            keywords: this.customKeywords,
          });
        }
      }
    } catch (err: any) {
      logger.warn(`[BusinessEngine] Init state load warning: ${err.message}`);
    }
  }

  async start(options?: {
    countryScope?: string;
    industryKey?: string;
    keywords?: string[];
    campaignId?: string;
    resetCooldowns?: boolean;
  }): Promise<BusinessEngineStatus> {
    this.isRunning = true;
    this.startedAt = new Date();
    if (options?.countryScope) this.countryScope = options.countryScope.toUpperCase();
    if (options?.industryKey) this.industryKey = options.industryKey;
    if (options?.keywords) this.customKeywords = options.keywords;
    if (options?.campaignId) this.activeCampaignId = options.campaignId;

    if (options?.resetCooldowns) {
      await this.clearAllCooldowns();
    } else if (options?.countryScope && options.countryScope !== "AUTO") {
      // User explicitly targeted a specific country -> clear cooldown for that country so manual command starts immediately
      await this.clearCountryCooldowns(options.countryScope);
    }

    logger.info(
      `[BusinessEngine] Engine started. Scope: ${this.countryScope}, Industry: ${this.industryKey}`
    );

    await this.persistState();

    // Start background loop if not already cycling
    if (!this.timer) {
      this.scheduleNextTick(1000); // First tick immediately in 1 sec
    }

    return this.getStatus();
  }

  async stop(): Promise<BusinessEngineStatus> {
    this.isRunning = false;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }

    logger.info("[BusinessEngine] Engine stopped by user.");
    await this.persistState();
    return this.getStatus();
  }

  getStatus(): BusinessEngineStatus {
    const currentCountryCode = this.getCurrentCountryCode();
    const countryObj = TARGET_COUNTRY_CATALOG[currentCountryCode];
    const cities = countryObj?.cities || ["Berlin"];
    const currentCity = cities[this.cityCursor % cities.length] || "Global";
    const indObj =
      INDUSTRY_CATEGORIES.find((i) => i.key === this.industryKey) ||
      INDUSTRY_CATEGORIES[this.industryCursor % INDUSTRY_CATEGORIES.length];

    return {
      isRunning: this.isRunning,
      countryScope: this.countryScope,
      countryName:
        this.countryScope === "AUTO"
          ? "انتخاب خودکار هوشمند (Global Auto-Pilot)"
          : countryObj?.nameFa || this.countryScope,
      currentCountry: countryObj ? `${countryObj.nameFa} (${countryObj.name})` : currentCountryCode,
      currentCity,
      currentIndustry: indObj ? indObj.nameFa : this.industryKey,
      discoveredTotal: this.discoveredTotal,
      newLeadsTotal: this.newLeadsTotal,
      duplicatesTotal: this.duplicatesTotal,
      citiesTraversedCount: this.citiesTraversedCount,
      lastTickAt: this.lastTickAt ? this.lastTickAt.toISOString() : null,
      startedAt: this.startedAt ? this.startedAt.toISOString() : null,
      history: [],
    };
  }

  async isCityInCooldown(countryCode: string, city: string, industryKey?: string): Promise<boolean> {
    try {
      const redis = getRedisClient();
      const sector = industryKey ? `:${industryKey.toLowerCase().trim()}` : "";
      const scopedKey = `${REDIS_CITY_COOLDOWN_PREFIX}${countryCode.toUpperCase()}:${city.toLowerCase().trim()}${sector}`;
      const val = await redis.get(scopedKey);
      return Boolean(val);
    } catch {
      return false;
    }
  }

  async markCityScanned(countryCode: string, city: string, industryKey?: string): Promise<void> {
    try {
      const redis = getRedisClient();
      const sector = industryKey ? `:${industryKey.toLowerCase().trim()}` : "";
      const scopedKey = `${REDIS_CITY_COOLDOWN_PREFIX}${countryCode.toUpperCase()}:${city.toLowerCase().trim()}${sector}`;
      await redis.setex(scopedKey, CITY_COOLDOWN_TTL_SECONDS, new Date().toISOString());
      logger.info(
        `[BusinessEngine] 🏷 City cooldown flag set for 7 days: ${city} (${countryCode})${sector ? ` [${industryKey}]` : ""}`
      );
    } catch (err: any) {
      logger.warn(`[BusinessEngine] markCityScanned error: ${err.message}`);
    }
  }

  async clearCityCooldown(countryCode: string, city: string, industryKey?: string): Promise<void> {
    try {
      const redis = getRedisClient();
      if (industryKey) {
        const key = `${REDIS_CITY_COOLDOWN_PREFIX}${countryCode.toUpperCase()}:${city.toLowerCase().trim()}:${industryKey.toLowerCase().trim()}`;
        await redis.del(key);
      } else {
        const pattern = `${REDIS_CITY_COOLDOWN_PREFIX}${countryCode.toUpperCase()}:${city.toLowerCase().trim()}*`;
        const keys = await redis.keys(pattern);
        if (keys.length > 0) await redis.del(...keys);
      }
    } catch {}
  }

  async clearCountryCooldowns(countryCode: string): Promise<number> {
    try {
      const redis = getRedisClient();
      const pattern = `${REDIS_CITY_COOLDOWN_PREFIX}${countryCode.toUpperCase()}:*`;
      const keys = await redis.keys(pattern);
      if (keys.length > 0) {
        await redis.del(...keys);
        logger.info(`[BusinessEngine] 🧹 Cleared ${keys.length} cooldown keys for country ${countryCode}`);
      }
      return keys.length;
    } catch {
      return 0;
    }
  }

  async clearAllCooldowns(): Promise<number> {
    try {
      const redis = getRedisClient();
      const pattern = `${REDIS_CITY_COOLDOWN_PREFIX}*`;
      const keys = await redis.keys(pattern);
      if (keys.length > 0) {
        await redis.del(...keys);
        logger.info(`[BusinessEngine] 🧹 Cleared ${keys.length} total city cooldown keys.`);
      }
      return keys.length;
    } catch {
      return 0;
    }
  }

  private getCurrentCountryCode(): string {
    if (this.countryScope !== "AUTO" && TARGET_COUNTRY_CATALOG[this.countryScope]) {
      if (!isCountryExcluded(this.countryScope)) {
        return this.countryScope;
      }
    }
    const validAutoCountries = AUTO_PILOT_COUNTRIES.filter((c) => !isCountryExcluded(c));
    const idx = this.countryCursor % validAutoCountries.length;
    return validAutoCountries[idx] || "DE";
  }

  private scheduleNextTick(delayMs = 12000): void {
    if (!this.isRunning) return;
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(async () => {
      try {
        await this.executeTick();
      } catch (err: any) {
        logger.error(`[BusinessEngine] Tick execution error: ${err.message}`);
      } finally {
        if (this.isRunning) {
          // Polite delay between cities to respect API quotas and rate limits
          this.scheduleNextTick(12000);
        }
      }
    }, delayMs);
  }

  /**
   * Executes a single continuous harvest tick across the targeted country & city
   */
  async executeTick(): Promise<void> {
    if (!this.isRunning || this.isProcessingTick) return;
    this.isProcessingTick = true;

    try {
      const countryCode = this.getCurrentCountryCode();
      if (isCountryExcluded(countryCode)) {
        logger.info(`[BusinessEngine] Skipping blacklisted country: ${countryCode}`);
        this.countryCursor++;
        return;
      }
      const countryObj = TARGET_COUNTRY_CATALOG[countryCode];
      if (!countryObj) {
        this.countryCursor++;
        return;
      }

      const cities = countryObj.cities;

      // 1. Industry resolution first so cooldown is checked per industry
      let industryObj = INDUSTRY_CATEGORIES.find((i) => i.key === this.industryKey);
      if (!industryObj || this.industryKey === "all_industries") {
        industryObj = INDUSTRY_CATEGORIES[(this.industryCursor % (INDUSTRY_CATEGORIES.length - 1)) + 1];
      }
      const activeIndustryKey = industryObj?.key || "all_industries";

      // 2. Find the next city in this country that is NOT in 7-day cooldown for this industry
      let chosenCity: string | null = null;
      let checkCount = 0;

      while (checkCount < cities.length) {
        const candidate = cities[this.cityCursor % cities.length];
        const inCooldown = await this.isCityInCooldown(countryCode, candidate, activeIndustryKey);
        if (!inCooldown) {
          chosenCity = candidate;
          break;
        } else {
          logger.info(
            `[BusinessEngine] ⏭ Skipping ${candidate} (${countryCode}) [${activeIndustryKey}] - already scanned within 7-day cooldown.`
          );
          this.cityCursor++;
          checkCount++;
        }
      }

      // If ALL cities in this country have been scanned for this industry within 7 days:
      if (!chosenCity) {
        logger.info(
          `[BusinessEngine] 🏁 All cities in ${countryObj.nameFa} (${countryCode}) scanned for ${industryObj?.nameFa || activeIndustryKey} within 7 days. Advancing industry/country.`
        );
        this.cityCursor = 0;
        this.industryCursor++;
        if (this.countryScope === "AUTO") {
          this.countryCursor++;
        }
        await this.persistState();
        return;
      }

      const city = chosenCity;

      const terms = [
        ...this.customKeywords,
        ...(industryObj?.terms || ["store", "boutique", "clinic", "company"]),
      ];

      const chosenTerm = terms[this.cityCursor % terms.length];

      logger.info(
        `[BusinessEngine] ⚡ Tick running on ${city}, ${countryObj.name} | Sector: ${industryObj?.nameFa} ("${chosenTerm}")`
      );

      // 1. Live harvest from OpenStreetMap / Nominatim
      const osmResults = await this.harvestFromOsm(city, countryCode, countryObj.name, chosenTerm);

      // 2. Secondary live harvest from Serper Google Search if API Key exists
      const serperResults = await this.harvestFromSerper(city, countryCode, countryObj.name, chosenTerm);

      // Merge results deduplicated by unique external ID
      const candidates = new Map<string, NormalizedBusinessResult>();
      for (const item of [...osmResults, ...serperResults]) {
        if (item.name && item.name.length > 1 && !candidates.has(item.externalId)) {
          candidates.set(item.externalId, item);
        }
      }

      let tickDiscovered = candidates.size;
      let tickNew = 0;

      // Ingest leads into database
      for (const item of candidates.values()) {
        try {
          const res = await ingestBusinessLead(item, this.activeCampaignId || undefined);
          this.discoveredTotal++;
          if (res.isNew) {
            this.newLeadsTotal++;
            tickNew++;
            // Automatically evaluate for high-potential lead & trigger Gemini analysis + WhatsApp alert
            this.evaluateAndAutoAnalyzeOpportunity(res.opportunityId).catch((aiErr) => {
              logger.warn(`[BusinessEngine] Auto Gemini evaluation error for ${res.opportunityId}: ${aiErr.message}`);
            });
          } else {
            this.duplicatesTotal++;
          }
        } catch (ingestErr: any) {
          logger.warn(`[BusinessEngine] Ingest item error: ${ingestErr.message}`);
        }
      }

      this.citiesTraversedCount++;
      this.lastTickAt = new Date();

      logger.info(
        `[BusinessEngine] ✔ Completed tick for ${city}: ${tickDiscovered} harvested, ${tickNew} new opportunities created. Total in engine: ${this.newLeadsTotal}`
      );

      // Flag this city + industry in Redis with 7-day cooldown so it won't be redundantly re-scanned for this sector
      await this.markCityScanned(countryCode, city, activeIndustryKey);

      // Check 18:00 Asia/Tehran daily CSV report schedule for Motor 1
      await this.checkDailyReportSchedule().catch((repErr) => {
        logger.warn(`[BusinessEngine] Daily report check error: ${repErr.message}`);
      });

      // Advance cursors for next tick
      this.cityCursor++;
      if (this.cityCursor >= cities.length) {
        this.cityCursor = 0;
        this.industryCursor++;
        if (this.countryScope === "AUTO") {
          this.countryCursor++;
        }
      }

      // Persist state & log tick to history in Redis
      await this.persistState();
      await this.pushHistoryItem({
        timestamp: new Date().toISOString(),
        city,
        country: countryObj.nameFa,
        industry: industryObj?.nameFa || chosenTerm,
        discovered: tickDiscovered,
        newCount: tickNew,
      });
    } finally {
      this.isProcessingTick = false;
    }
  }

  private async harvestFromOsm(
    city: string,
    countryCode: string,
    countryName: string,
    term: string
  ): Promise<NormalizedBusinessResult[]> {
    const list: NormalizedBusinessResult[] = [];
    try {
      const q = `${term} ${city}`;
      let url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
        q
      )}&format=json&addressdetails=1&extratags=1&limit=20`;

      if (countryCode && countryCode !== "GLOBAL") {
        url += `&countrycodes=${encodeURIComponent(countryCode.toLowerCase())}`;
      }

      const res = await fetch(url, {
        headers: {
          "User-Agent": COMPLIANT_UA,
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(7000),
      });

      if (!res.ok) return list;

      const data: any[] = await res.json();
      if (!Array.isArray(data)) return list;

      for (const place of data) {
        const extra = place.extratags || {};
        const addr = place.address || {};
        const street = [addr.road, addr.house_number].filter(Boolean).join(" ");
        const fullAddr = [street, addr.postcode, addr.city || city, countryName].filter(Boolean).join(", ");

        const websiteUrl = extra.website || extra["contact:website"] || extra.url || null;
        const phone = extra.phone || extra["contact:phone"] || extra["contact:mobile"] || addr.phone || null;
        const email = extra.email || extra["contact:email"] || null;

        let instagram = extra["contact:instagram"] || extra.instagram || extra["social:instagram"] || null;
        if (instagram && !instagram.startsWith("http")) {
          instagram = `https://instagram.com/${instagram.replace(/^@/, "")}`;
        }

        let facebook = extra["contact:facebook"] || extra.facebook || extra["social:facebook"] || null;
        if (facebook && !facebook.startsWith("http")) {
          facebook = `https://facebook.com/${facebook}`;
        }

        let whatsapp = extra["contact:whatsapp"] || extra.whatsapp || extra["social:whatsapp"] || null;
        if (whatsapp && (whatsapp.includes("wa.me") || whatsapp.includes("api.whatsapp.com"))) {
          const match = whatsapp.match(/(?:wa\.me\/|phone=)([0-9+]+)/i);
          if (match) whatsapp = match[1];
        }

        let telegram = extra["contact:telegram"] || extra.telegram || extra["social:telegram"] || null;
        if (telegram && !telegram.startsWith("http")) {
          telegram = `https://t.me/${telegram.replace(/^@/, "")}`;
        }

        let vk = extra["contact:vk"] || extra.vk || extra["social:vk"] || null;
        if (vk && !vk.startsWith("http")) {
          vk = `https://vk.com/${vk.replace(/^@/, "")}`;
        }

        let linkedin = extra["contact:linkedin"] || extra.linkedin || extra["social:linkedin"] || null;
        if (linkedin && !linkedin.startsWith("http")) {
          linkedin = `https://linkedin.com/company/${linkedin.replace(/^@/, "")}`;
        }

        let cleanName = place.name;
        if (!cleanName && place.display_name) {
          cleanName = place.display_name.split(",")[0].trim();
        }

        if (cleanName && cleanName.length > 1) {
          list.push({
            sourceId: "BIZ-F01",
            externalId: `osm-${place.osm_type || "node"}-${place.osm_id || place.place_id}`,
            name: cleanName,
            category: place.type || extra.shop || extra.craft || extra.amenity || term,
            countryCode,
            countryName,
            city: addr.city || addr.town || addr.municipality || city,
            address: fullAddr || undefined,
            websiteUrl,
            phone,
            email,
            instagramUrl: instagram,
            facebookUrl: facebook,
            whatsappPhone: whatsapp,
            linkedinUrl: linkedin,
            latitude: place.lat ? parseFloat(place.lat) : null,
            longitude: place.lon ? parseFloat(place.lon) : null,
            provenance: {
              source: "Nominatim Live Global Radar",
              osm_id: String(place.osm_id || place.place_id),
              ...(telegram ? { telegram } : {}),
              ...(vk ? { vk } : {}),
            },
            rawMetadata: { ...place, telegram, vk, linkedin, provider: "nominatim-continuous" },
          });
        }
      }
    } catch (err: any) {
      logger.warn(`[BusinessEngine] Nominatim fetch error on ${city}: ${err.message}`);
    }
    return list;
  }

  private async harvestFromSerper(
    city: string,
    countryCode: string,
    countryName: string,
    term: string
  ): Promise<NormalizedBusinessResult[]> {
    const list: NormalizedBusinessResult[] = [];
    const apiKey = process.env.SERPER_API_KEY;
    if (!apiKey) return list;

    try {
      const query = `"${city}" "${term}" (contact OR phone OR email OR whatsapp OR telegram OR "t.me" OR instagram OR vk) site:instagram.com OR site:facebook.com OR site:t.me OR site:vk.com`;
      const res = await fetch("https://google.serper.dev/search", {
        method: "POST",
        headers: {
          "X-API-KEY": apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          q: query,
          gl: countryCode.toLowerCase() === "ir" ? "ae" : countryCode.toLowerCase(),
          num: 10,
        }),
        signal: AbortSignal.timeout(6000),
      });

      if (!res.ok) return list;

      const data = await res.json();
      const organic = data.organic || [];

      for (const item of organic) {
        let name = item.title ? item.title.split(/[-–|•(@]/)[0].trim() : "";
        if (!name || name.length < 2 || name.toLowerCase().includes("instagram") || name.toLowerCase().includes("facebook")) {
          continue;
        }

        const snippet = item.snippet || "";
        const phoneMatch = snippet.match(/(?:\+?[0-9]{1,4}[ -]?)?(?:0|\(?\d{2,4}\)?)?[ -]?\d{3,4}[ -]?\d{3,4}/);
        const emailMatch = snippet.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
        const waMatch = snippet.match(/(?:wa\.me\/|whatsapp:\s*)([0-9+]+)/i);
        const tgMatch = snippet.match(/(?:t\.me\/|telegram:\s*@?)([a-zA-Z0-9_]{4,32})/i);
        const vkMatch = snippet.match(/(?:vk\.com\/)([a-zA-Z0-9_.-]+)/i);

        const instagramUrl = item.link?.includes("instagram.com") ? item.link : null;
        const facebookUrl = item.link?.includes("facebook.com") ? item.link : null;
        const telegramUrl = item.link?.includes("t.me") ? item.link : (tgMatch ? `https://t.me/${tgMatch[1]}` : null);
        const vkUrl = item.link?.includes("vk.com") ? item.link : (vkMatch ? `https://vk.com/${vkMatch[1]}` : null);
        const whatsappPhone = waMatch ? waMatch[1] : null;

        list.push({
          sourceId: "BIZ-F01",
          externalId: `serper-radar-${encodeURIComponent(item.link || name)}`,
          name,
          category: term,
          countryCode,
          countryName,
          city,
          address: `${city}, ${countryName}`,
          websiteUrl: null, // Sourced through social/radar without dedicated official website
          phone: phoneMatch ? phoneMatch[0].trim() : null,
          email: emailMatch ? emailMatch[0].trim() : null,
          instagramUrl,
          facebookUrl,
          whatsappPhone,
          provenance: {
            source: "Serper Web & Social Radar",
            url: item.link,
            ...(telegramUrl ? { telegram: telegramUrl } : {}),
            ...(vkUrl ? { vk: vkUrl } : {}),
          },
          rawMetadata: {
            snippet,
            link: item.link,
            title: item.title,
            telegram: telegramUrl,
            vk: vkUrl,
          },
        });
      }
    } catch {
      // Ignore Serper glitch and continue smoothly
    }
    return list;
  }

  /**
   * Evaluates if a newly discovered business has high potential.
   * If qualified, automatically triggers Gemini analysis without requiring user intervention.
   * If Gemini confirms a high opportunity score (>= 60), sends a detailed instant WhatsApp alert.
   */
  async evaluateAndAutoAnalyzeOpportunity(opportunityId: string): Promise<void> {
    const opp = await prisma.opportunity.findUnique({
      where: { id: opportunityId },
      include: {
        businessLead: true,
        contacts: true,
      },
    });

    if (!opp || !opp.businessLead) return;
    const b = opp.businessLead;

    // Check Qualification Criteria:
    // 1. Must have at least one direct contact channel (phone, WhatsApp, email, or Instagram)
    const hasDirectContact = Boolean(
      b.phone || b.whatsappPhone || b.email || b.instagramUrl || (opp.contacts && opp.contacts.length > 0)
    );

    if (!hasDirectContact) {
      return; // Skip if no communication channel
    }

    // 2. High-value conditions:
    // - Lacks website (100% need for website creation)
    // - Or is in high-conversion commercial sector (dental, clinics, legal, architecture, luxury hotel, manufacturing, boutique)
    const hasNoWebsite =
      !b.officialWebsiteUrl ||
      b.websiteStatus === "NO_WEBSITE_FOUND_IN_PROVIDER_DATA" ||
      b.websiteStatus === "WEBSITE_CONFIRMED_UNAVAILABLE";
    const sectorLower = (b.businessType || b.industryKey || "").toLowerCase();
    const isPrioritySector = [
      "clinic", "dentist", "doctor", "law", "recht", "notar", "architect", "bau",
      "hotel", "restaurant", "factory", "mfg", "boutique", "fashion", "trading",
      "کلینیک", "دندانپزشکی", "پزشک", "وکالت", "حقوقی", "معماری", "ساختمان", "هتل", "رستوران", "کارخانه", "تولیدی", "پوشاک"
    ].some((k) => sectorLower.includes(k) || (opp.title || "").toLowerCase().includes(k));

    if (!hasNoWebsite && !isPrioritySector && (opp.scoreOverall ?? 0) < 55) {
      return; // Not high enough potential
    }

    logger.info(
      `[BusinessEngine] 🎯 High-potential business lead detected: "${opp.title}" (${opp.city}, ${opp.countryName}). Auto-analyzing with Gemini without human intervention...`
    );

    try {
      // Run Gemini analysis automatically without requiring human confirmation
      const { analysis } = await analyzeOpportunityWithGemini(opp.id, {
        forceReanalyze: true,
        language: "fa",
      });

      const finalScore = analysis.opportunityScore ?? opp.scoreOverall ?? 70;

      // If Gemini approves and score is high (>= 60):
      if (finalScore >= 60) {
        logger.info(
          `[BusinessEngine] ⭐ Gemini confirmed high-potential business lead! Score: ${finalScore}/100. Dispatching instant WhatsApp alert...`
        );

        // Update priority in DB
        await prisma.opportunity.update({
          where: { id: opp.id },
          data: {
            priority: "HIGH",
            status: "QUALIFIED",
          },
        });

        // Generate personalized UrumSima prototype pitch and auto-send outreach
        const { businessOutreachEngine } = await import("@/modules/ai-outreach/business-outreach-engine");
        businessOutreachEngine.generateBusinessOutreach(opp.id).catch((cgErr) => {
          logger.warn(`[BusinessEngine] Business outreach generation warning for ${opp.id}: ${cgErr.message}`);
        });

        // Send Instant WhatsApp Alert to user
        await this.sendHighPotentialWhatsAppAlert(opp, b, analysis, finalScore);
      }
    } catch (aiErr: any) {
      logger.warn(`[BusinessEngine] Gemini auto-analysis failed for ${opp.id}: ${aiErr.message}`);
    }
  }

  private async sendHighPotentialWhatsAppAlert(
    opp: any,
    b: any,
    analysis: any,
    score: number
  ): Promise<void> {
    const toPhone = process.env.WHATSAPP_RECIPIENT_PHONE || "989339455473";

    const websiteStatusText = b.officialWebsiteUrl
      ? `دارای وب‌سایت (${b.officialWebsiteUrl}) - نیازمند بازطراحی و سئو`
      : "❌ فاقد وب‌سایت رسمی (فرصت طلایی طراحی و راه‌اندازی سایت و فروشگاه اختصاصی)";

    const contactsList: string[] = [];
    if (b.phone) contactsList.push(`• شماره تماس مستقیم: ${b.phone}`);
    if (b.whatsappPhone) {
      const cleanWa = b.whatsappPhone.replace(/[^0-9]/g, "");
      contactsList.push(`• واتساپ کارفرما: https://wa.me/${cleanWa}`);
    }
    if (b.email) contactsList.push(`• ایمیل سازمانی: ${b.email}`);
    if (b.instagramUrl) contactsList.push(`• صفحه اینستاگرام: ${b.instagramUrl}`);

    const reasonsList =
      Array.isArray(analysis.opportunityReasons) && analysis.opportunityReasons.length > 0
        ? analysis.opportunityReasons.slice(0, 3).map((r: string) => `• ${r}`).join("\n")
        : "• دارای پتانسیل بالای درآمدی و نیاز مبرم به حضور دیجیتال";

    const servicesList =
      Array.isArray(analysis.recommendedServices) && analysis.recommendedServices.length > 0
        ? analysis.recommendedServices.slice(0, 3).map((s: string) => `• ${s}`).join("\n")
        : "• طراحی وب‌سایت اختصاصی و سئو";

    const draftMsg = analysis.outreachDraft?.body
      ? `\n\n📝 *پیش‌نویس پیام اولیه برای کارفرما:*\n"${analysis.outreachDraft.body.slice(0, 300)}..."`
      : "";

    const alertText = `🔥 *فرصت طلایی کسب‌وکار شناسایی شد (موتور ۱)*
━━━━━━━━━━━━━━━━━━━━
💎 *نام کسب‌وکار:* ${opp.title}
🏢 *صنف و حوزه:* ${b.businessType || b.industryKey || "عمومی / بازرگانی"}
📍 *موقعیت:* ${opp.city || "—"}، ${opp.countryName || "جهانی"}
🗺️ *آدرس:* ${opp.address || opp.city || "در سامانه ثبت شده"}

🌐 *وضعیت وب‌سایت:*
${websiteStatusText}

📞 *کانال‌های ارتباطی مستقیم:*
${contactsList.length > 0 ? contactsList.join("\n") : "• استخراج شده در سامانه"}

⭐ *امتیاز ارزیابی و شانس قرارداد:* ${score}/100
━━━━━━━━━━━━━━━━━━━━
🤖 *تحلیل استراتژیک هوش مصنوعی (Gemini):*
${analysis.businessSummary || "کسب‌وکار واجد شرایط با پتانسیل بالای جذب قرارداد توسعه وب."}

💡 *دلایل شانس بالای بستن قرارداد:*
${reasonsList}

🛠️ *خدمات پیشنهادی به این کسب‌وکار:*
${servicesList}${draftMsg}

🔗 *مشاهده پرونده کامل در سامانه:*
http://localhost:3000/opportunities/${opp.id}

🚀 *تایید و ارسال هوشمند پیام با ChatGPT:*
جهت ارسال خودکار پیام اولیه به زبان مقصد کارفرما:
۱. ارسال با ۱ کلیک: http://localhost:3000/api/ai-outreach/approve?id=${opp.id}
۲. یا پاسخ متنی در واتساپ: تایید ${opp.id}
━━━━━━━━━━━━━━━━━━━━`;

    try {
      const res = await whatsappClient.sendTextMessage(toPhone, alertText);
      if (res.success) {
        logger.info(`[BusinessEngine] Instant WhatsApp alert sent to ${toPhone} for opp ${opp.id}`);
        await prisma.activity.create({
          data: {
            opportunityId: opp.id,
            type: "OUTREACH_LOGGED",
            description: `هشدار فوری فرصت طلایی کسب‌وکار از طریق واتساپ به ${toPhone} ارسال شد.`,
            metadata: { score, messageId: res.messageId },
          },
        }).catch(() => {});
      }
    } catch (err: any) {
      logger.error(`[BusinessEngine] Failed sending WhatsApp alert: ${err.message}`);
    }
  }

  /**
   * Checks if 18:00 Asia/Tehran daily report should run for Motor 1 (Business Leads)
   */
  async checkDailyReportSchedule(): Promise<boolean> {
    const now = new Date();
    const window = calculateTehranReportWindow(now);

    const targetHour = process.env.DAILY_REPORT_HOUR ? parseInt(process.env.DAILY_REPORT_HOUR, 10) : 18;
    const targetMinute = process.env.DAILY_REPORT_MINUTE ? parseInt(process.env.DAILY_REPORT_MINUTE, 10) : 0;

    // Get current hour and minute in Tehran
    const tehranParts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Tehran",
      hour: "numeric",
      minute: "numeric",
      hour12: false,
    }).formatToParts(now);

    const tehranHour = parseInt(tehranParts.find((p) => p.type === "hour")?.value || "0", 10);
    const tehranMinute = parseInt(tehranParts.find((p) => p.type === "minute")?.value || "0", 10);

    const isDue = tehranHour > targetHour || (tehranHour === targetHour && tehranMinute >= targetMinute);

    if (isDue) {
      const reportKey = `${window.reportDateStr}-biz`;
      const existingReport = await prisma.dailyReport.findFirst({
        where: { reportDate: reportKey, status: "COMPLETED" },
      });

      if (!existingReport) {
        logger.info(
          `[BusinessEngine] 18:00 Asia/Tehran reached (${tehranHour}:${tehranMinute}). Triggering Motor 1 daily CSV report for ${window.reportDateStr}...`
        );
        await businessDailyReportService.generateDailyReport();
        return true;
      }
    }

    return false;
  }

  private async persistState(): Promise<void> {
    try {
      const redis = getRedisClient();
      await redis.set(
        REDIS_STATE_KEY,
        JSON.stringify({
          isRunning: this.isRunning,
          countryScope: this.countryScope,
          industryKey: this.industryKey,
          customKeywords: this.customKeywords,
          discoveredTotal: this.discoveredTotal,
          newLeadsTotal: this.newLeadsTotal,
          duplicatesTotal: this.duplicatesTotal,
          citiesTraversedCount: this.citiesTraversedCount,
          countryCursor: this.countryCursor,
          cityCursor: this.cityCursor,
          industryCursor: this.industryCursor,
          activeCampaignId: this.activeCampaignId,
          lastTickAt: this.lastTickAt ? this.lastTickAt.toISOString() : null,
          startedAt: this.startedAt ? this.startedAt.toISOString() : null,
        })
      );
    } catch (err: any) {
      logger.warn(`[BusinessEngine] Persist state error: ${err.message}`);
    }
  }

  private async pushHistoryItem(item: {
    timestamp: string;
    city: string;
    country: string;
    industry: string;
    discovered: number;
    newCount: number;
  }): Promise<void> {
    try {
      const redis = getRedisClient();
      await redis.lpush(REDIS_HISTORY_KEY, JSON.stringify(item));
      await redis.ltrim(REDIS_HISTORY_KEY, 0, 49); // Keep latest 50 ticks
    } catch {}
  }

  async getRecentHistory(): Promise<any[]> {
    try {
      const redis = getRedisClient();
      const items = await redis.lrange(REDIS_HISTORY_KEY, 0, 19);
      return items.map((i) => JSON.parse(i));
    } catch {
      return [];
    }
  }
}

export const globalBusinessMonitoringEngine = new GlobalBusinessMonitoringEngine();
export default globalBusinessMonitoringEngine;

