/**
 * Utility to resolve source platform key into friendly title, flag, color, and category
 */

export interface SourceMeta {
  key: string;
  name: string;
  flag: string;
  color: {
    bg: string;
    text: string;
    border: string;
    badge: string;
  };
  region: "IRAN" | "TURKEY" | "MIDDLE_EAST" | "EUROPE" | "USA" | "GLOBAL";
  categoryName: string;
}

export function resolveSourceMeta(
  sourcePlatform?: string | null,
  opportunity?: {
    type?: string | null;
    countryCode?: string | null;
    countryName?: string | null;
    city?: string | null;
    projectListing?: {
      sourcePlatform?: string | null;
      canonicalUrl?: string | null;
      originalUrl?: string | null;
      category?: string | null;
    } | null;
  } | null
): SourceMeta {
  const rawKey = (
    sourcePlatform ||
    opportunity?.projectListing?.sourcePlatform ||
    ""
  ).trim().toLowerCase();

  const canonicalUrl = (
    opportunity?.projectListing?.canonicalUrl ||
    opportunity?.projectListing?.originalUrl ||
    ""
  ).toLowerCase();

  // 1. Iranian Platforms (First Priority)
  if (rawKey.includes("divar") || canonicalUrl.includes("divar.ir")) {
    return {
      key: "divar",
      name: "دیوار (Divar)",
      flag: "🇮🇷",
      color: {
        bg: "bg-red-50",
        text: "text-red-700",
        border: "border-red-200",
        badge: "bg-red-100 text-red-800",
      },
      region: "IRAN",
      categoryName: "آگهی‌های ایران",
    };
  }

  if (rawKey.includes("karlancer") || canonicalUrl.includes("karlancer.com")) {
    return {
      key: "karlancer",
      name: "کارلنسر (Karlancer)",
      flag: "🇮🇷",
      color: {
        bg: "bg-indigo-50",
        text: "text-indigo-700",
        border: "border-indigo-200",
        badge: "bg-indigo-100 text-indigo-800",
      },
      region: "IRAN",
      categoryName: "فریلنسینگ ایران",
    };
  }

  if (rawKey.includes("ponisha") || canonicalUrl.includes("ponisha.ir")) {
    return {
      key: "ponisha",
      name: "پونیشا (Ponisha)",
      flag: "🇮🇷",
      color: {
        bg: "bg-blue-50",
        text: "text-blue-700",
        border: "border-blue-200",
        badge: "bg-blue-100 text-blue-800",
      },
      region: "IRAN",
      categoryName: "فریلنسینگ ایران",
    };
  }

  if (rawKey.includes("sheypoor") || canonicalUrl.includes("sheypoor.com")) {
    return {
      key: "sheypoor",
      name: "شیپور (Sheypoor)",
      flag: "🇮🇷",
      color: {
        bg: "bg-teal-50",
        text: "text-teal-700",
        border: "border-teal-200",
        badge: "bg-teal-100 text-teal-800",
      },
      region: "IRAN",
      categoryName: "آگهی‌های ایران",
    };
  }

  // 2. Turkey Platforms (Sahibinden, Letgo, Armut)
  if (
    rawKey.includes("sahibinden") ||
    canonicalUrl.includes("sahibinden.com")
  ) {
    return {
      key: "sahibinden",
      name: "صاحبیندن ترکیه (Sahibinden)",
      flag: "🇹🇷",
      color: {
        bg: "bg-amber-50",
        text: "text-amber-800",
        border: "border-amber-200",
        badge: "bg-amber-100 text-amber-900",
      },
      region: "TURKEY",
      categoryName: "آگهی‌های ترکیه",
    };
  }

  if (rawKey.includes("letgo") || canonicalUrl.includes("letgo")) {
    return {
      key: "letgo",
      name: "لت‌گو ترکیه (Letgo)",
      flag: "🇹🇷",
      color: {
        bg: "bg-rose-50",
        text: "text-rose-700",
        border: "border-rose-200",
        badge: "bg-rose-100 text-rose-800",
      },
      region: "TURKEY",
      categoryName: "آگهی‌های ترکیه",
    };
  }

  // 3. Middle East / UAE / Iraq / Gulf
  if (rawKey.includes("dubizzle") || canonicalUrl.includes("dubizzle")) {
    const isSaudi = rawKey.includes("saudi");
    const isKuwait = rawKey.includes("kuwait");
    const flag = isSaudi ? "🇸🇦" : isKuwait ? "🇰🇼" : "🇦🇪";
    const countryName = isSaudi ? "عربستان" : isKuwait ? "کویت" : "امارات";
    return {
      key: "dubizzle",
      name: `دوبیزل ${countryName} (Dubizzle)`,
      flag,
      color: {
        bg: "bg-red-50",
        text: "text-red-700",
        border: "border-red-200",
        badge: "bg-red-100 text-red-800",
      },
      region: "MIDDLE_EAST",
      categoryName: "آگهی‌های خاورمیانه",
    };
  }

  if (rawKey.includes("opensooq") || canonicalUrl.includes("opensooq")) {
    return {
      key: "opensooq",
      name: "اوپن‌سوق خاورمیانه (OpenSooq)",
      flag: "🇮🇶",
      color: {
        bg: "bg-sky-50",
        text: "text-sky-700",
        border: "border-sky-200",
        badge: "bg-sky-100 text-sky-800",
      },
      region: "MIDDLE_EAST",
      categoryName: "آگهی‌های عراق و خاورمیانه",
    };
  }

  if (rawKey.includes("mourjan") || canonicalUrl.includes("mourjan")) {
    return {
      key: "mourjan",
      name: "مرجان امارات و خلیج‌فارس (Mourjan)",
      flag: "🇦🇪",
      color: {
        bg: "bg-emerald-50",
        text: "text-emerald-700",
        border: "border-emerald-200",
        badge: "bg-emerald-100 text-emerald-800",
      },
      region: "MIDDLE_EAST",
      categoryName: "آگهی‌های امارات",
    };
  }

  if (rawKey.includes("property-finder") || canonicalUrl.includes("propertyfinder")) {
    return {
      key: "property-finder",
      name: "پراپرتی فایندر (Property Finder)",
      flag: "🇦🇪",
      color: {
        bg: "bg-violet-50",
        text: "text-violet-700",
        border: "border-violet-200",
        badge: "bg-violet-100 text-violet-800",
      },
      region: "MIDDLE_EAST",
      categoryName: "املاک و کسب‌وکار امارات",
    };
  }

  // 4. European Official Procurement & Jobs
  if (rawKey.includes("ted") || canonicalUrl.includes("ted.europa.eu")) {
    return {
      key: "ted",
      name: "مناقصات رسمی اروپا (TED)",
      flag: "🇪🇺",
      color: {
        bg: "bg-blue-50",
        text: "text-blue-700",
        border: "border-blue-200",
        badge: "bg-blue-100 text-blue-800",
      },
      region: "EUROPE",
      categoryName: "مناقصات دولتی اروپا",
    };
  }

  if (rawKey.includes("arbeitnow") || canonicalUrl.includes("arbeitnow")) {
    return {
      key: "arbeitnow",
      name: "آربایت‌ناو آلمان (Arbeitnow)",
      flag: "🇩🇪",
      color: {
        bg: "bg-amber-50",
        text: "text-amber-800",
        border: "border-amber-200",
        badge: "bg-amber-100 text-amber-900",
      },
      region: "EUROPE",
      categoryName: "فرصت‌های آلمان",
    };
  }

  // 5. Reddit Communities
  if (rawKey.includes("reddit") || canonicalUrl.includes("reddit.com")) {
    let sub = "عمومی";
    if (rawKey.includes("forhirefreelance")) sub = "r/ForHireFreelance";
    else if (rawKey.includes("forhire")) sub = "r/forhire";
    else if (rawKey.includes("hiredev")) sub = "r/hiredev";
    else if (rawKey.includes("webdev")) sub = "r/webdev";
    else if (rawKey.includes("frontend")) sub = "r/Frontend";
    else if (rawKey.includes("backend")) sub = "r/backend";
    else if (rawKey.includes("wordpress")) sub = "r/WordPress";
    else if (rawKey.includes("shopify")) sub = "r/Shopify";
    else if (rawKey.includes("woocommerce")) sub = "r/WooCommerce";
    else if (rawKey.includes("startups")) sub = "r/startups";
    else if (rawKey.includes("smallbusiness")) sub = "r/smallbusiness";
    else if (rawKey.includes("indiehackers")) sub = "r/indiehackers";
    else if (rawKey.includes("saas")) sub = "r/SaaS";
    else if (rawKey.includes("uxdesign")) sub = "r/UXDesign";
    else if (rawKey.includes("web-design")) sub = "r/web_design";

    return {
      key: "reddit",
      name: `ردیت (${sub})`,
      flag: "🌐",
      color: {
        bg: "bg-orange-50",
        text: "text-orange-700",
        border: "border-orange-200",
        badge: "bg-orange-100 text-orange-800",
      },
      region: "GLOBAL",
      categoryName: "انجمن‌های تخصصی ردیت",
    };
  }

  // 6. Social Networks (B-1 Category)
  if (rawKey.includes("x-twitter") || rawKey.includes("twitter") || canonicalUrl.includes("x.com") || canonicalUrl.includes("twitter.com")) {
    return {
      key: "twitter",
      name: "ایکس / توییتر (X Twitter)",
      flag: "𝕏",
      color: {
        bg: "bg-slate-100",
        text: "text-slate-800",
        border: "border-slate-300",
        badge: "bg-slate-200 text-slate-900",
      },
      region: "GLOBAL",
      categoryName: "شبکه‌های اجتماعی",
    };
  }

  if (rawKey.includes("instagram") || canonicalUrl.includes("instagram.com")) {
    return {
      key: "instagram",
      name: "اینستاگرام (Instagram)",
      flag: "📷",
      color: {
        bg: "bg-pink-50",
        text: "text-pink-700",
        border: "border-pink-200",
        badge: "bg-pink-100 text-pink-800",
      },
      region: "GLOBAL",
      categoryName: "شبکه‌های اجتماعی",
    };
  }

  if (rawKey.includes("tiktok") || canonicalUrl.includes("tiktok.com")) {
    return {
      key: "tiktok",
      name: "تیک‌تاک (TikTok)",
      flag: "📱",
      color: {
        bg: "bg-cyan-50",
        text: "text-cyan-700",
        border: "border-cyan-200",
        badge: "bg-cyan-100 text-cyan-800",
      },
      region: "GLOBAL",
      categoryName: "شبکه‌های اجتماعی",
    };
  }

  if (rawKey.includes("bluesky") || canonicalUrl.includes("bsky.app")) {
    return {
      key: "bluesky",
      name: "بلو‌اسکای (Bluesky)",
      flag: "🦋",
      color: {
        bg: "bg-sky-50",
        text: "text-sky-700",
        border: "border-sky-200",
        badge: "bg-sky-100 text-sky-800",
      },
      region: "GLOBAL",
      categoryName: "شبکه‌های اجتماعی",
    };
  }

  if (rawKey.includes("mastodon") || canonicalUrl.includes("mastodon")) {
    return {
      key: "mastodon",
      name: "مستودون (Mastodon)",
      flag: "🐘",
      color: {
        bg: "bg-purple-50",
        text: "text-purple-700",
        border: "border-purple-200",
        badge: "bg-purple-100 text-purple-800",
      },
      region: "GLOBAL",
      categoryName: "فدیورس / غیرمتمرکز",
    };
  }

  if (rawKey.includes("youtube") || canonicalUrl.includes("youtube.com")) {
    return {
      key: "youtube",
      name: "یوتیوب (YouTube)",
      flag: "▶️",
      color: {
        bg: "bg-red-50",
        text: "text-red-700",
        border: "border-red-200",
        badge: "bg-red-100 text-red-800",
      },
      region: "GLOBAL",
      categoryName: "شبکه‌های ویدیویی",
    };
  }

  // 7. Tech & Freelance Portals
  if (rawKey.includes("hackernews") || rawKey.includes("hn") || canonicalUrl.includes("news.ycombinator.com")) {
    return {
      key: "hackernews",
      name: "هکرنیوز (Hacker News Freelance)",
      flag: "🔶",
      color: {
        bg: "bg-orange-50",
        text: "text-orange-800",
        border: "border-orange-200",
        badge: "bg-orange-100 text-orange-900",
      },
      region: "GLOBAL",
      categoryName: "جامعه استارتاپی YC",
    };
  }

  if (rawKey.includes("freelancer") || canonicalUrl.includes("freelancer.com")) {
    return {
      key: "freelancer",
      name: "فریلنسر دات کام (Freelancer.com)",
      flag: "🌐",
      color: {
        bg: "bg-blue-50",
        text: "text-blue-700",
        border: "border-blue-200",
        badge: "bg-blue-100 text-blue-800",
      },
      region: "GLOBAL",
      categoryName: "پلتفرم‌های بین‌المللی",
    };
  }

  if (rawKey.includes("craigslist") || canonicalUrl.includes("craigslist.org")) {
    return {
      key: "craigslist",
      name: "کریگزلیست (Craigslist Gigs)",
      flag: "🇺🇸",
      color: {
        bg: "bg-purple-50",
        text: "text-purple-700",
        border: "border-purple-200",
        badge: "bg-purple-100 text-purple-800",
      },
      region: "USA",
      categoryName: "نیازمندی‌های ایالات متحده",
    };
  }

  if (rawKey.includes("weworkremotely") || canonicalUrl.includes("weworkremotely.com")) {
    return {
      key: "weworkremotely",
      name: "وی‌ورک ریموتلی (WeWorkRemotely)",
      flag: "💼",
      color: {
        bg: "bg-red-50",
        text: "text-red-700",
        border: "border-red-200",
        badge: "bg-red-100 text-red-800",
      },
      region: "GLOBAL",
      categoryName: "فرصت‌های ریموت",
    };
  }

  if (rawKey.includes("remoteok") || canonicalUrl.includes("remoteok.com")) {
    return {
      key: "remoteok",
      name: "ریموت اوکی (RemoteOK)",
      flag: "🌐",
      color: {
        bg: "bg-rose-50",
        text: "text-rose-700",
        border: "border-rose-200",
        badge: "bg-rose-100 text-rose-800",
      },
      region: "GLOBAL",
      categoryName: "فرصت‌های ریموت",
    };
  }

  if (rawKey.includes("social-web-radar") || rawKey.includes("radar")) {
    return {
      key: "radar",
      name: "رادار وب و شبکه‌های اجتماعی (Radar)",
      flag: "🛰️",
      color: {
        bg: "bg-cyan-50",
        text: "text-cyan-700",
        border: "border-cyan-200",
        badge: "bg-cyan-100 text-cyan-800",
      },
      region: "GLOBAL",
      categoryName: "پایش هوشمند وب",
    };
  }

  // 8. Fallback to Country / Business Lead if Motor A
  const country = opportunity?.countryName || opportunity?.countryCode || "";
  let countryFlag = "🌐";
  if (country.toLowerCase().includes("iran") || country.includes("ایران")) countryFlag = "🇮🇷";
  else if (country.toLowerCase().includes("turkey") || country.includes("ترکیه")) countryFlag = "🇹🇷";
  else if (country.toLowerCase().includes("germany") || country.includes("آلمان")) countryFlag = "🇩🇪";
  else if (country.toLowerCase().includes("emirates") || country.toLowerCase().includes("uae") || country.includes("امارات")) countryFlag = "🇦🇪";
  else if (country.toLowerCase().includes("iraq") || country.includes("عراق")) countryFlag = "🇮🇶";
  else if (country.toLowerCase().includes("united states") || country.toLowerCase().includes("usa")) countryFlag = "🇺🇸";

  const isMotorA = opportunity?.type === "BUSINESS_LEAD" || !opportunity?.projectListing;

  return {
    key: rawKey || (isMotorA ? "motor-a" : "motor-b"),
    name: rawKey
      ? rawKey.replace(/^b-\d+-/, "").replace(/-/g, " ")
      : isMotorA
      ? `کسب‌وکار محلی (${country || "موتور A"})`
      : "پایش پروژه‌ها (موتور B)",
    flag: countryFlag,
    color: {
      bg: "bg-slate-50",
      text: "text-slate-700",
      border: "border-slate-200",
      badge: "bg-slate-100 text-slate-800",
    },
    region: countryFlag === "🇮🇷" ? "IRAN" : countryFlag === "🇹🇷" ? "TURKEY" : "GLOBAL",
    categoryName: isMotorA ? "موتور A (کسب‌وکارها)" : "موتور B (پروژه‌ها)",
  };
}

