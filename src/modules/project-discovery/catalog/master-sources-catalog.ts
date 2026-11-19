/**
 * Master Source Catalog for Motor B (Project Discovery & Tender Engine)
 * Automatically codifies all 425 platforms, communities, classifieds, and RFP registries requested by the user.
 */

export interface MasterSourceDefinition {
  id: string;
  name: string;
  categoryNumber: number;
  categoryName: string;
  categoryType: string;
  canonicalUrl: string;
  domain: string;
  countryCode: string;
  languages: string[];
  searchQuery: string;
}

export const MASTER_SOURCES_CATALOG: MasterSourceDefinition[] = [
  {
    "id": "b-1-facebook",
    "name": "Facebook",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://www.facebook.com/",
    "domain": "facebook.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:facebook.com (\"looking for web developer\" OR \"need a website\" OR \"hiring web designer\" OR \"طراحی سایت\")"
  },
  {
    "id": "b-1-facebook-groups",
    "name": "Facebook Groups",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://www.facebook.com/groups/",
    "domain": "facebook.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:facebook.com (\"looking for web developer\" OR \"need a website\" OR \"hiring web designer\" OR \"طراحی سایت\")"
  },
  {
    "id": "b-1-facebook-marketplace",
    "name": "Facebook Marketplace",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://www.facebook.com/marketplace/",
    "domain": "facebook.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:facebook.com (\"looking for web developer\" OR \"need a website\" OR \"hiring web designer\" OR \"طراحی سایت\")"
  },
  {
    "id": "b-1-x-twitter",
    "name": "X (Twitter)",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://x.com/",
    "domain": "x.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:x.com (\"looking for web developer\" OR \"need a website\" OR \"hiring full stack\" OR \"freelance web project\")"
  },
  {
    "id": "b-1-linkedin",
    "name": "LinkedIn",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://www.linkedin.com/",
    "domain": "linkedin.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:linkedin.com/posts OR site:linkedin.com/pulse (\"looking for web developer\" OR \"hiring a web designer\" OR \"need a website\")"
  },
  {
    "id": "b-1-linkedin-posts-search",
    "name": "LinkedIn Posts Search",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://www.linkedin.com/search/results/content/",
    "domain": "linkedin.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:linkedin.com/posts OR site:linkedin.com/pulse (\"looking for web developer\" OR \"hiring a web designer\" OR \"need a website\")"
  },
  {
    "id": "b-1-instagram",
    "name": "Instagram",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://www.instagram.com/",
    "domain": "instagram.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:instagram.com (\"looking for web developer\" OR \"need a website\" OR \"hiring web designer\")"
  },
  {
    "id": "b-1-threads",
    "name": "Threads",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://www.threads.net/",
    "domain": "threads.net",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:threads.net (\"looking for web developer\" OR \"need a website\" OR \"hiring web designer\")"
  },
  {
    "id": "b-1-bluesky",
    "name": "Bluesky",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://bsky.app/",
    "domain": "bsky.app",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:bsky.app (\"looking for web developer\" OR \"need a website\" OR \"hiring full stack\" OR \"freelance web project\")"
  },
  {
    "id": "b-1-mastodon",
    "name": "Mastodon",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://mastodon.social/",
    "domain": "mastodon.social",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:mastodon.social (\"looking for web developer\" OR \"need a website\" OR \"hiring web designer\")"
  },
  {
    "id": "b-1-tumblr",
    "name": "Tumblr",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://www.tumblr.com/",
    "domain": "tumblr.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:tumblr.com (\"looking for web developer\" OR \"need a website\" OR \"hiring web designer\")"
  },
  {
    "id": "b-1-pinterest",
    "name": "Pinterest",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://www.pinterest.com/",
    "domain": "pinterest.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:pinterest.com (\"looking for web developer\" OR \"need a website\" OR \"hiring web designer\")"
  },
  {
    "id": "b-1-tiktok",
    "name": "TikTok",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://www.tiktok.com/",
    "domain": "tiktok.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:tiktok.com (\"looking for web developer\" OR \"need a website\" OR \"hiring web designer\")"
  },
  {
    "id": "b-1-youtube",
    "name": "YouTube",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://www.youtube.com/",
    "domain": "youtube.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:youtube.com (\"looking for web developer\" OR \"need a website\" OR \"hiring web designer\")"
  },
  {
    "id": "b-1-meetup",
    "name": "Meetup",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://www.meetup.com/",
    "domain": "meetup.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:meetup.com (\"looking for web developer\" OR \"need a website\" OR \"hiring web designer\")"
  },
  {
    "id": "b-1-nextdoor",
    "name": "Nextdoor",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://nextdoor.com/",
    "domain": "nextdoor.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:nextdoor.com (\"looking for web developer\" OR \"need a website\" OR \"hiring web designer\")"
  },
  {
    "id": "b-1-alignable",
    "name": "Alignable",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://www.alignable.com/",
    "domain": "alignable.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:alignable.com (\"looking for web developer\" OR \"need a website\" OR \"hiring web designer\")"
  },
  {
    "id": "b-1-minds",
    "name": "Minds",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://www.minds.com/",
    "domain": "minds.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:minds.com (\"looking for web developer\" OR \"need a website\" OR \"hiring web designer\")"
  },
  {
    "id": "b-1-gettr",
    "name": "GETTR",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://gettr.com/",
    "domain": "gettr.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:gettr.com (\"looking for web developer\" OR \"need a website\" OR \"hiring web designer\")"
  },
  {
    "id": "b-1-gab",
    "name": "Gab",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://gab.com/",
    "domain": "gab.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:gab.com (\"looking for web developer\" OR \"need a website\" OR \"hiring web designer\")"
  },
  {
    "id": "b-1-parler",
    "name": "Parler",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://www.parler.com/",
    "domain": "parler.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:parler.com (\"looking for web developer\" OR \"need a website\" OR \"hiring web designer\")"
  },
  {
    "id": "b-1-vero",
    "name": "Vero",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://vero.co/",
    "domain": "vero.co",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:vero.co (\"looking for web developer\" OR \"need a website\" OR \"hiring web designer\")"
  },
  {
    "id": "b-1-mixi",
    "name": "Mixi",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://www.mixi.com/",
    "domain": "mixi.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:mixi.com (\"looking for web developer\" OR \"need a website\" OR \"hiring web designer\")"
  },
  {
    "id": "b-1-vk",
    "name": "VK",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://vk.com/",
    "domain": "vk.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:vk.com (\"требуется разработчик\" OR \"нужен сайт\" OR \"ищу программиста\" OR \"разработка сайта\")"
  },
  {
    "id": "b-1-odnoklassniki",
    "name": "Odnoklassniki",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://ok.ru/",
    "domain": "ok.ru",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:ok.ru (\"требуется разработчик\" OR \"нужен сайт\" OR \"ищу программиста\" OR \"разработка сайта\")"
  },
  {
    "id": "b-1-weibo",
    "name": "Weibo",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://www.weibo.com/",
    "domain": "weibo.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:weibo.com (\"开发网站\" OR \"需要做网站\" OR \"招程序员\" OR \"网站外包\")"
  },
  {
    "id": "b-1-xiaohongshu",
    "name": "Xiaohongshu",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://www.xiaohongshu.com/",
    "domain": "xiaohongshu.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:xiaohongshu.com (\"开发网站\" OR \"需要做网站\" OR \"招程序员\" OR \"网站外包\")"
  },
  {
    "id": "b-1-douyin",
    "name": "Douyin",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://www.douyin.com/",
    "domain": "douyin.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:douyin.com (\"开发网站\" OR \"需要做网站\" OR \"招程序员\" OR \"网站外包\")"
  },
  {
    "id": "b-1-wechat",
    "name": "WeChat",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://www.wechat.com/",
    "domain": "wechat.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:wechat.com (\"looking for web developer\" OR \"need a website\" OR \"hiring web designer\")"
  },
  {
    "id": "b-1-line",
    "name": "LINE",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://line.me/",
    "domain": "line.me",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:line.me (\"looking for web developer\" OR \"need a website\" OR \"hiring web designer\")"
  },
  {
    "id": "b-1-kakaotalk",
    "name": "KakaoTalk",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://www.kakao.com/",
    "domain": "kakao.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:kakao.com (\"looking for web developer\" OR \"need a website\" OR \"hiring web designer\")"
  },
  {
    "id": "b-1-band",
    "name": "BAND",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://band.us/",
    "domain": "band.us",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:band.us (\"looking for web developer\" OR \"need a website\" OR \"hiring web designer\")"
  },
  {
    "id": "b-1-naver",
    "name": "Naver",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://www.naver.com/",
    "domain": "naver.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:naver.com (\"looking for web developer\" OR \"need a website\" OR \"hiring web designer\")"
  },
  {
    "id": "b-1-qzone",
    "name": "Qzone",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://www.qzone.qq.com/",
    "domain": "qzone.qq.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:qzone.qq.com (\"looking for web developer\" OR \"need a website\" OR \"hiring web designer\")"
  },
  {
    "id": "b-1-sina",
    "name": "Sina",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://www.sina.com.cn/",
    "domain": "sina.com.cn",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:sina.com.cn (\"looking for web developer\" OR \"need a website\" OR \"hiring web designer\")"
  },
  {
    "id": "b-1-taringa",
    "name": "Taringa",
    "categoryNumber": 1,
    "categoryName": "شبکههای اجتماعی",
    "categoryType": "SOCIAL",
    "canonicalUrl": "https://www.taringa.net/",
    "domain": "taringa.net",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa",
      "ru",
      "zh",
      "ja",
      "ko",
      "ar"
    ],
    "searchQuery": "site:taringa.net (\"looking for web developer\" OR \"need a website\" OR \"hiring web designer\")"
  },
  {
    "id": "b-2-reddit-r-forhire",
    "name": "Reddit r/forhire",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.reddit.com/r/forhire/",
    "domain": "reddit.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:reddit.com/r/forhire (\"hiring\" OR \"looking for developer\" OR \"need a website\" OR \"[Hiring]\" OR \"freelance\" OR \"job\" OR \"bounty\")"
  },
  {
    "id": "b-2-reddit-r-webdeveloperjobs",
    "name": "Reddit r/WebDeveloperJobs",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.reddit.com/r/WebDeveloperJobs/",
    "domain": "reddit.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:reddit.com/r/WebDeveloperJobs (\"hiring\" OR \"looking for developer\" OR \"need a website\" OR \"[Hiring]\" OR \"freelance\" OR \"job\" OR \"bounty\")"
  },
  {
    "id": "b-2-reddit-r-forhirefreelance",
    "name": "Reddit r/ForHireFreelance",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.reddit.com/r/ForHireFreelance/",
    "domain": "reddit.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:reddit.com/r/ForHireFreelance (\"hiring\" OR \"looking for developer\" OR \"need a website\" OR \"[Hiring]\" OR \"freelance\" OR \"job\" OR \"bounty\")"
  },
  {
    "id": "b-2-reddit-r-hiredev",
    "name": "Reddit r/hiredev",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.reddit.com/r/hiredev/",
    "domain": "reddit.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:reddit.com/r/hiredev (\"hiring\" OR \"looking for developer\" OR \"need a website\" OR \"[Hiring]\" OR \"freelance\" OR \"job\" OR \"bounty\")"
  },
  {
    "id": "b-2-reddit-r-websiteservices",
    "name": "Reddit r/websiteservices",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.reddit.com/r/websiteservices/",
    "domain": "reddit.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:reddit.com/r/websiteservices (\"hiring\" OR \"looking for developer\" OR \"need a website\" OR \"[Hiring]\" OR \"freelance\" OR \"job\" OR \"bounty\")"
  },
  {
    "id": "b-2-reddit-r-smallbusiness",
    "name": "Reddit r/smallbusiness",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.reddit.com/r/smallbusiness/",
    "domain": "reddit.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:reddit.com/r/smallbusiness (\"hiring\" OR \"looking for developer\" OR \"need a website\" OR \"[Hiring]\" OR \"freelance\" OR \"job\" OR \"bounty\")"
  },
  {
    "id": "b-2-reddit-r-smallbusinessowner",
    "name": "Reddit r/smallbusinessowner",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.reddit.com/r/smallbusinessowner/",
    "domain": "reddit.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:reddit.com/r/smallbusinessowner (\"hiring\" OR \"looking for developer\" OR \"need a website\" OR \"[Hiring]\" OR \"freelance\" OR \"job\" OR \"bounty\")"
  },
  {
    "id": "b-2-reddit-r-entrepreneur",
    "name": "Reddit r/Entrepreneur",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.reddit.com/r/Entrepreneur/",
    "domain": "reddit.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:reddit.com/r/Entrepreneur (\"hiring\" OR \"looking for developer\" OR \"need a website\" OR \"[Hiring]\" OR \"freelance\" OR \"job\" OR \"bounty\")"
  },
  {
    "id": "b-2-reddit-r-startups",
    "name": "Reddit r/startups",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.reddit.com/r/startups/",
    "domain": "reddit.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:reddit.com/r/startups (\"hiring\" OR \"looking for developer\" OR \"need a website\" OR \"[Hiring]\" OR \"freelance\" OR \"job\" OR \"bounty\")"
  },
  {
    "id": "b-2-reddit-r-webdev",
    "name": "Reddit r/webdev",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.reddit.com/r/webdev/",
    "domain": "reddit.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:reddit.com/r/webdev (\"hiring\" OR \"looking for developer\" OR \"need a website\" OR \"[Hiring]\" OR \"freelance\" OR \"job\" OR \"bounty\")"
  },
  {
    "id": "b-2-reddit-r-web-design",
    "name": "Reddit r/web_design",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.reddit.com/r/web_design/",
    "domain": "reddit.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:reddit.com/r/web_design (\"hiring\" OR \"looking for developer\" OR \"need a website\" OR \"[Hiring]\" OR \"freelance\" OR \"job\" OR \"bounty\")"
  },
  {
    "id": "b-2-reddit-r-wordpress",
    "name": "Reddit r/WordPress",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.reddit.com/r/Wordpress/",
    "domain": "reddit.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:reddit.com/r/WordPress (\"hiring\" OR \"looking for developer\" OR \"need a website\" OR \"[Hiring]\" OR \"freelance\" OR \"job\" OR \"bounty\")"
  },
  {
    "id": "b-2-reddit-r-shopify",
    "name": "Reddit r/Shopify",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.reddit.com/r/shopify/",
    "domain": "reddit.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:reddit.com/r/Shopify (\"hiring\" OR \"looking for developer\" OR \"need a website\" OR \"[Hiring]\" OR \"freelance\" OR \"job\" OR \"bounty\")"
  },
  {
    "id": "b-2-reddit-r-woocommerce",
    "name": "Reddit r/WooCommerce",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.reddit.com/r/woocommerce/",
    "domain": "reddit.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:reddit.com/r/WooCommerce (\"hiring\" OR \"looking for developer\" OR \"need a website\" OR \"[Hiring]\" OR \"freelance\" OR \"job\" OR \"bounty\")"
  },
  {
    "id": "b-2-reddit-r-frontend",
    "name": "Reddit r/Frontend",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.reddit.com/r/Frontend/",
    "domain": "reddit.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:reddit.com/r/Frontend (\"hiring\" OR \"looking for developer\" OR \"need a website\" OR \"[Hiring]\" OR \"freelance\" OR \"job\" OR \"bounty\")"
  },
  {
    "id": "b-2-reddit-r-backend",
    "name": "Reddit r/backend",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.reddit.com/r/backend/",
    "domain": "reddit.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:reddit.com/r/backend (\"hiring\" OR \"looking for developer\" OR \"need a website\" OR \"[Hiring]\" OR \"freelance\" OR \"job\" OR \"bounty\")"
  },
  {
    "id": "b-2-reddit-r-forhiredev",
    "name": "Reddit r/forhiredev",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.reddit.com/r/forhiredev/",
    "domain": "reddit.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:reddit.com/r/forhiredev (\"hiring\" OR \"looking for developer\" OR \"need a website\" OR \"[Hiring]\" OR \"freelance\" OR \"job\" OR \"bounty\")"
  },
  {
    "id": "b-2-reddit-r-design",
    "name": "Reddit r/Design",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.reddit.com/r/Design/",
    "domain": "reddit.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:reddit.com/r/Design (\"hiring\" OR \"looking for developer\" OR \"need a website\" OR \"[Hiring]\" OR \"freelance\" OR \"job\" OR \"bounty\")"
  },
  {
    "id": "b-2-reddit-r-uxdesign",
    "name": "Reddit r/UXDesign",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.reddit.com/r/UXDesign/",
    "domain": "reddit.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:reddit.com/r/UXDesign (\"hiring\" OR \"looking for developer\" OR \"need a website\" OR \"[Hiring]\" OR \"freelance\" OR \"job\" OR \"bounty\")"
  },
  {
    "id": "b-2-reddit-r-sideproject",
    "name": "Reddit r/SideProject",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.reddit.com/r/SideProject/",
    "domain": "reddit.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:reddit.com/r/SideProject (\"hiring\" OR \"looking for developer\" OR \"need a website\" OR \"[Hiring]\" OR \"freelance\" OR \"job\" OR \"bounty\")"
  },
  {
    "id": "b-2-reddit-r-saas",
    "name": "Reddit r/SaaS",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.reddit.com/r/SaaS/",
    "domain": "reddit.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:reddit.com/r/SaaS (\"hiring\" OR \"looking for developer\" OR \"need a website\" OR \"[Hiring]\" OR \"freelance\" OR \"job\" OR \"bounty\")"
  },
  {
    "id": "b-2-reddit-r-microsaas",
    "name": "Reddit r/microsaas",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.reddit.com/r/microsaas/",
    "domain": "reddit.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:reddit.com/r/microsaas (\"hiring\" OR \"looking for developer\" OR \"need a website\" OR \"[Hiring]\" OR \"freelance\" OR \"job\" OR \"bounty\")"
  },
  {
    "id": "b-2-reddit-r-indiehackers",
    "name": "Reddit r/indiehackers",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.reddit.com/r/indiehackers/",
    "domain": "reddit.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:reddit.com/r/indiehackers (\"hiring\" OR \"looking for developer\" OR \"need a website\" OR \"[Hiring]\" OR \"freelance\" OR \"job\" OR \"bounty\")"
  },
  {
    "id": "b-2-reddit-r-buildinpublic",
    "name": "Reddit r/BuildInPublic",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.reddit.com/r/BuildInPublic/",
    "domain": "reddit.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:reddit.com/r/BuildInPublic (\"hiring\" OR \"looking for developer\" OR \"need a website\" OR \"[Hiring]\" OR \"freelance\" OR \"job\" OR \"bounty\")"
  },
  {
    "id": "b-2-reddit-r-entrepreneurridealong",
    "name": "Reddit r/EntrepreneurRideAlong",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.reddit.com/r/EntrepreneurRideAlong/",
    "domain": "reddit.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:reddit.com/r/EntrepreneurRideAlong (\"hiring\" OR \"looking for developer\" OR \"need a website\" OR \"[Hiring]\" OR \"freelance\" OR \"job\" OR \"bounty\")"
  },
  {
    "id": "b-2-reddit-r-startup-ideas",
    "name": "Reddit r/startup_ideas",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.reddit.com/r/startup_ideas/",
    "domain": "reddit.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:reddit.com/r/startup_ideas (\"hiring\" OR \"looking for developer\" OR \"need a website\" OR \"[Hiring]\" OR \"freelance\" OR \"job\" OR \"bounty\")"
  },
  {
    "id": "b-2-reddit-r-imadethis",
    "name": "Reddit r/IMadeThis",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.reddit.com/r/IMadeThis/",
    "domain": "reddit.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:reddit.com/r/IMadeThis (\"hiring\" OR \"looking for developer\" OR \"need a website\" OR \"[Hiring]\" OR \"freelance\" OR \"job\" OR \"bounty\")"
  },
  {
    "id": "b-2-reddit-r-alphaandbetausers",
    "name": "Reddit r/alphaandbetausers",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.reddit.com/r/alphaandbetausers/",
    "domain": "reddit.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:reddit.com/r/alphaandbetausers (\"hiring\" OR \"looking for developer\" OR \"need a website\" OR \"[Hiring]\" OR \"freelance\" OR \"job\" OR \"bounty\")"
  },
  {
    "id": "b-2-reddit-r-cofounders",
    "name": "Reddit r/CoFounders",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.reddit.com/r/CoFounders/",
    "domain": "reddit.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:reddit.com/r/CoFounders (\"hiring\" OR \"looking for developer\" OR \"need a website\" OR \"[Hiring]\" OR \"freelance\" OR \"job\" OR \"bounty\")"
  },
  {
    "id": "b-2-hacker-news",
    "name": "Hacker News",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://news.ycombinator.com/",
    "domain": "news.ycombinator.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:news.ycombinator.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-2-indie-hackers",
    "name": "Indie Hackers",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.indiehackers.com/",
    "domain": "indiehackers.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:indiehackers.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-2-product-hunt",
    "name": "Product Hunt",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.producthunt.com/",
    "domain": "producthunt.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:producthunt.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-2-startups-com",
    "name": "Startups.com",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.startups.com/",
    "domain": "startups.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:startups.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-2-growthhackers",
    "name": "GrowthHackers",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.growthhackers.com/",
    "domain": "growthhackers.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:growthhackers.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-2-warrior-forum",
    "name": "Warrior Forum",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.warriorforum.com/",
    "domain": "warriorforum.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:warriorforum.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-2-blackhatworld",
    "name": "BlackHatWorld",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.blackhatworld.com/",
    "domain": "blackhatworld.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:blackhatworld.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-2-web-hosting-talk",
    "name": "Web Hosting Talk",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.webhostingtalk.com/",
    "domain": "webhostingtalk.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:webhostingtalk.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-2-sitepoint-community",
    "name": "SitePoint Community",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.sitepoint.com/community/",
    "domain": "sitepoint.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:sitepoint.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-2-digital-point",
    "name": "Digital Point",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.digitalpoint.com/",
    "domain": "digitalpoint.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:digitalpoint.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-2-namepros",
    "name": "NamePros",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.namepros.com/",
    "domain": "namepros.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:namepros.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-2-web-designer-forum",
    "name": "Web Designer Forum",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.webdesignerforum.co.uk/",
    "domain": "webdesignerforum.co.uk",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:webdesignerforum.co.uk (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-2-dnforum",
    "name": "DNForum",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.dnforum.com/",
    "domain": "dnforum.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:dnforum.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-2-coderanch",
    "name": "CodeRanch",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.coderanch.com/",
    "domain": "coderanch.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:coderanch.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-2-dev-community",
    "name": "DEV Community",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://dev.to/",
    "domain": "dev.to",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:dev.to (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-2-hashnode",
    "name": "Hashnode",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://hashnode.com/",
    "domain": "hashnode.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:hashnode.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-2-stack-overflow",
    "name": "Stack Overflow",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://stackoverflow.com/",
    "domain": "stackoverflow.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:stackoverflow.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-2-quora",
    "name": "Quora",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.quora.com/",
    "domain": "quora.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:quora.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-2-moz-community",
    "name": "Moz Community",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.moz.com/community/",
    "domain": "moz.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:moz.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-2-shopify-community",
    "name": "Shopify Community",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://community.shopify.com/",
    "domain": "community.shopify.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:community.shopify.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-2-wordpress-forums",
    "name": "WordPress Forums",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://wordpress.org/support/forums/",
    "domain": "wordpress.org",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:wordpress.org (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-2-webflow-forum",
    "name": "Webflow Forum",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://discourse.webflow.com/",
    "domain": "discourse.webflow.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:discourse.webflow.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-2-bubble-forum",
    "name": "Bubble Forum",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://forum.bubble.io/",
    "domain": "forum.bubble.io",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:forum.bubble.io (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-2-n8n-community",
    "name": "n8n Community",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://community.n8n.io/",
    "domain": "community.n8n.io",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:community.n8n.io (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-2-framer-forum",
    "name": "Framer Forum",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://forum.framer.com/",
    "domain": "forum.framer.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:forum.framer.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-2-cloudflare-community",
    "name": "Cloudflare Community",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://community.cloudflare.com/",
    "domain": "community.cloudflare.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:community.cloudflare.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-2-cloudflare-community-2",
    "name": "Cloudflare Community",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://community.cloudflare.com/",
    "domain": "community.cloudflare.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:community.cloudflare.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-2-spiceworks",
    "name": "Spiceworks",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://community.spiceworks.com/",
    "domain": "community.spiceworks.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:community.spiceworks.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-2-indie-hackers-community",
    "name": "Indie Hackers Community",
    "categoryNumber": 2,
    "categoryName": "انجمنها و جوامع عمومی اینترنتی",
    "categoryType": "FORUM",
    "canonicalUrl": "https://www.indiehackers.com/",
    "domain": "indiehackers.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:indiehackers.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-3-discord",
    "name": "Discord",
    "categoryNumber": 3,
    "categoryName": "گروهها و جوامع Slack و Discord",
    "categoryType": "COMMUNITY",
    "canonicalUrl": "https://discord.com/",
    "domain": "discord.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:discord.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-3-slack",
    "name": "Slack",
    "categoryNumber": 3,
    "categoryName": "گروهها و جوامع Slack و Discord",
    "categoryType": "COMMUNITY",
    "canonicalUrl": "https://www.slack.com/",
    "domain": "slack.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:slack.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-3-launch-club",
    "name": "Launch Club",
    "categoryNumber": 3,
    "categoryName": "گروهها و جوامع Slack و Discord",
    "categoryType": "COMMUNITY",
    "canonicalUrl": "https://www.launchclub.io/",
    "domain": "launchclub.io",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:launchclub.io (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-3-wip",
    "name": "WIP",
    "categoryNumber": 3,
    "categoryName": "گروهها و جوامع Slack و Discord",
    "categoryType": "COMMUNITY",
    "canonicalUrl": "https://www.wip.co/",
    "domain": "wip.co",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:wip.co (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-3-makerlog",
    "name": "Makerlog",
    "categoryNumber": 3,
    "categoryName": "گروهها و جوامع Slack و Discord",
    "categoryType": "COMMUNITY",
    "canonicalUrl": "https://www.makerlog.com/",
    "domain": "makerlog.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:makerlog.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-3-cofounderslab",
    "name": "CoFoundersLab",
    "categoryNumber": 3,
    "categoryName": "گروهها و جوامع Slack و Discord",
    "categoryType": "COMMUNITY",
    "canonicalUrl": "https://www.cofounderslab.com/",
    "domain": "cofounderslab.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:cofounderslab.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-3-founders-caf",
    "name": "Founders Café",
    "categoryNumber": 3,
    "categoryName": "گروهها و جوامع Slack و Discord",
    "categoryType": "COMMUNITY",
    "canonicalUrl": "https://www.founderscafe.io/",
    "domain": "founderscafe.io",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:founderscafe.io (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-3-growthmentor",
    "name": "GrowthMentor",
    "categoryNumber": 3,
    "categoryName": "گروهها و جوامع Slack و Discord",
    "categoryType": "COMMUNITY",
    "canonicalUrl": "https://www.growthmentor.com/",
    "domain": "growthmentor.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:growthmentor.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-3-polywork",
    "name": "Polywork",
    "categoryNumber": 3,
    "categoryName": "گروهها و جوامع Slack و Discord",
    "categoryType": "COMMUNITY",
    "canonicalUrl": "https://www.polywork.com/",
    "domain": "polywork.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:polywork.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-3-skool-communities",
    "name": "Skool Communities",
    "categoryNumber": 3,
    "categoryName": "گروهها و جوامع Slack و Discord",
    "categoryType": "COMMUNITY",
    "canonicalUrl": "https://www.skool.com/",
    "domain": "skool.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:skool.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-3-circle-communities",
    "name": "Circle Communities",
    "categoryNumber": 3,
    "categoryName": "گروهها و جوامع Slack و Discord",
    "categoryType": "COMMUNITY",
    "canonicalUrl": "https://www.circle.so/",
    "domain": "circle.so",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:circle.so (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-3-mighty-networks",
    "name": "Mighty Networks",
    "categoryNumber": 3,
    "categoryName": "گروهها و جوامع Slack و Discord",
    "categoryType": "COMMUNITY",
    "canonicalUrl": "https://www.mightynetworks.com/",
    "domain": "mightynetworks.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:mightynetworks.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-3-guild",
    "name": "Guild",
    "categoryNumber": 3,
    "categoryName": "گروهها و جوامع Slack و Discord",
    "categoryType": "COMMUNITY",
    "canonicalUrl": "https://www.guild.xyz/",
    "domain": "guild.xyz",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:guild.xyz (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-3-disboard",
    "name": "Disboard",
    "categoryNumber": 3,
    "categoryName": "گروهها و جوامع Slack و Discord",
    "categoryType": "COMMUNITY",
    "canonicalUrl": "https://www.disboard.org/",
    "domain": "disboard.org",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:disboard.org (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-3-discadia",
    "name": "Discadia",
    "categoryNumber": 3,
    "categoryName": "گروهها و جوامع Slack و Discord",
    "categoryType": "COMMUNITY",
    "canonicalUrl": "https://discadia.com/",
    "domain": "discadia.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:discadia.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-3-top-gg",
    "name": "Top.gg",
    "categoryNumber": 3,
    "categoryName": "گروهها و جوامع Slack و Discord",
    "categoryType": "COMMUNITY",
    "canonicalUrl": "https://top.gg/",
    "domain": "top.gg",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:top.gg (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-3-slofile",
    "name": "Slofile",
    "categoryNumber": 3,
    "categoryName": "گروهها و جوامع Slack و Discord",
    "categoryType": "COMMUNITY",
    "canonicalUrl": "https://slofile.com/",
    "domain": "slofile.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:slofile.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-3-slack-communities-directory",
    "name": "Slack Communities Directory",
    "categoryNumber": 3,
    "categoryName": "گروهها و جوامع Slack و Discord",
    "categoryType": "COMMUNITY",
    "canonicalUrl": "https://www.slacklist.info/",
    "domain": "slacklist.info",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:slacklist.info (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-3-f6s",
    "name": "F6S",
    "categoryNumber": 3,
    "categoryName": "گروهها و جوامع Slack و Discord",
    "categoryType": "COMMUNITY",
    "canonicalUrl": "https://www.f6s.com/",
    "domain": "f6s.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:f6s.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-3-y-combinator",
    "name": "Y Combinator",
    "categoryNumber": 3,
    "categoryName": "گروهها و جوامع Slack و Discord",
    "categoryType": "COMMUNITY",
    "canonicalUrl": "https://www.ycombinator.com/",
    "domain": "ycombinator.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:ycombinator.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-4-craigslist",
    "name": "Craigslist",
    "categoryNumber": 4,
    "categoryName": "سایتهای نیازمندی و آگهی عمومی آمریکا و کانادا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.craigslist.org/",
    "domain": "craigslist.org",
    "countryCode": "US",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:craigslist.org (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-4-kijiji",
    "name": "Kijiji",
    "categoryNumber": 4,
    "categoryName": "سایتهای نیازمندی و آگهی عمومی آمریکا و کانادا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.kijiji.ca/",
    "domain": "kijiji.ca",
    "countryCode": "US",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:kijiji.ca (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-4-locanto",
    "name": "Locanto",
    "categoryNumber": 4,
    "categoryName": "سایتهای نیازمندی و آگهی عمومی آمریکا و کانادا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.locanto.com/",
    "domain": "locanto.com",
    "countryCode": "US",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:locanto.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-4-oodle",
    "name": "Oodle",
    "categoryNumber": 4,
    "categoryName": "سایتهای نیازمندی و آگهی عمومی آمریکا و کانادا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.oodle.com/",
    "domain": "oodle.com",
    "countryCode": "US",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:oodle.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-4-geebo",
    "name": "Geebo",
    "categoryNumber": 4,
    "categoryName": "سایتهای نیازمندی و آگهی عمومی آمریکا و کانادا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.geebo.com/",
    "domain": "geebo.com",
    "countryCode": "US",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:geebo.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-4-adpost",
    "name": "Adpost",
    "categoryNumber": 4,
    "categoryName": "سایتهای نیازمندی و آگهی عمومی آمریکا و کانادا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.adpost.com/",
    "domain": "adpost.com",
    "countryCode": "US",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:adpost.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-4-hoobly",
    "name": "Hoobly",
    "categoryNumber": 4,
    "categoryName": "سایتهای نیازمندی و آگهی عمومی آمریکا و کانادا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.hoobly.com/",
    "domain": "hoobly.com",
    "countryCode": "US",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:hoobly.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-4-classifiedads",
    "name": "ClassifiedAds",
    "categoryNumber": 4,
    "categoryName": "سایتهای نیازمندی و آگهی عمومی آمریکا و کانادا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.classifiedads.com/",
    "domain": "classifiedads.com",
    "countryCode": "US",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:classifiedads.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-4-recycler",
    "name": "Recycler",
    "categoryNumber": 4,
    "categoryName": "سایتهای نیازمندی و آگهی عمومی آمریکا و کانادا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.recycler.com/",
    "domain": "recycler.com",
    "countryCode": "US",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:recycler.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-4-gsalr",
    "name": "GSALR",
    "categoryNumber": 4,
    "categoryName": "سایتهای نیازمندی و آگهی عمومی آمریکا و کانادا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.gsalr.com/",
    "domain": "gsalr.com",
    "countryCode": "US",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:gsalr.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-4-americanlisted",
    "name": "AmericanListed",
    "categoryNumber": 4,
    "categoryName": "سایتهای نیازمندی و آگهی عمومی آمریکا و کانادا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.americanlisted.com/",
    "domain": "americanlisted.com",
    "countryCode": "US",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:americanlisted.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-4-pennysaver",
    "name": "PennySaver",
    "categoryNumber": 4,
    "categoryName": "سایتهای نیازمندی و آگهی عمومی آمریکا و کانادا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.pennysaverusa.com/",
    "domain": "pennysaverusa.com",
    "countryCode": "US",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:pennysaverusa.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-4-cyclex",
    "name": "Cyclex",
    "categoryNumber": 4,
    "categoryName": "سایتهای نیازمندی و آگهی عمومی آمریکا و کانادا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.cyclex.com/",
    "domain": "cyclex.com",
    "countryCode": "US",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:cyclex.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-4-usnetads",
    "name": "USNetAds",
    "categoryNumber": 4,
    "categoryName": "سایتهای نیازمندی و آگهی عمومی آمریکا و کانادا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.usnetads.com/",
    "domain": "usnetads.com",
    "countryCode": "US",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:usnetads.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-4-oodle-classifieds",
    "name": "Oodle Classifieds",
    "categoryNumber": 4,
    "categoryName": "سایتهای نیازمندی و آگهی عمومی آمریکا و کانادا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.oodle.com/",
    "domain": "oodle.com",
    "countryCode": "US",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:oodle.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-4-canadianlisted",
    "name": "CanadianListed",
    "categoryNumber": 4,
    "categoryName": "سایتهای نیازمندی و آگهی عمومی آمریکا و کانادا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.canadianlisted.com/",
    "domain": "canadianlisted.com",
    "countryCode": "US",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:canadianlisted.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-4-used-ca",
    "name": "Used.ca",
    "categoryNumber": 4,
    "categoryName": "سایتهای نیازمندی و آگهی عمومی آمریکا و کانادا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.used.ca/",
    "domain": "used.ca",
    "countryCode": "US",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:used.ca (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-4-gottarent",
    "name": "GottaRent",
    "categoryNumber": 4,
    "categoryName": "سایتهای نیازمندی و آگهی عمومی آمریکا و کانادا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.gottarent.com/",
    "domain": "gottarent.com",
    "countryCode": "US",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:gottarent.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-5-gumtree-uk",
    "name": "Gumtree UK",
    "categoryNumber": 5,
    "categoryName": "انگلستان و ایرلند",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.gumtree.com/",
    "domain": "gumtree.com",
    "countryCode": "GB",
    "languages": [
      "en"
    ],
    "searchQuery": "site:gumtree.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-5-freeads",
    "name": "Freeads",
    "categoryNumber": 5,
    "categoryName": "انگلستان و ایرلند",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.freeads.co.uk/",
    "domain": "freeads.co.uk",
    "countryCode": "GB",
    "languages": [
      "en"
    ],
    "searchQuery": "site:freeads.co.uk (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-5-friday-ad",
    "name": "Friday-Ad",
    "categoryNumber": 5,
    "categoryName": "انگلستان و ایرلند",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.friday-ad.co.uk/",
    "domain": "friday-ad.co.uk",
    "countryCode": "GB",
    "languages": [
      "en"
    ],
    "searchQuery": "site:friday-ad.co.uk (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-5-preloved",
    "name": "Preloved",
    "categoryNumber": 5,
    "categoryName": "انگلستان و ایرلند",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.preloved.co.uk/",
    "domain": "preloved.co.uk",
    "countryCode": "GB",
    "languages": [
      "en"
    ],
    "searchQuery": "site:preloved.co.uk (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-5-adzuna",
    "name": "Adzuna",
    "categoryNumber": 5,
    "categoryName": "انگلستان و ایرلند",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.adzuna.co.uk/",
    "domain": "adzuna.co.uk",
    "countryCode": "GB",
    "languages": [
      "en"
    ],
    "searchQuery": "site:adzuna.co.uk (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-5-shpock",
    "name": "Shpock",
    "categoryNumber": 5,
    "categoryName": "انگلستان و ایرلند",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.shpock.com/",
    "domain": "shpock.com",
    "countryCode": "GB",
    "languages": [
      "en"
    ],
    "searchQuery": "site:shpock.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-5-loot",
    "name": "Loot",
    "categoryNumber": 5,
    "categoryName": "انگلستان و ایرلند",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.loot.com/",
    "domain": "loot.com",
    "countryCode": "GB",
    "languages": [
      "en"
    ],
    "searchQuery": "site:loot.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-5-irish-classifieds",
    "name": "Irish Classifieds",
    "categoryNumber": 5,
    "categoryName": "انگلستان و ایرلند",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.irishclassifieds.ie/",
    "domain": "irishclassifieds.ie",
    "countryCode": "GB",
    "languages": [
      "en"
    ],
    "searchQuery": "site:irishclassifieds.ie (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-5-donedeal",
    "name": "DoneDeal",
    "categoryNumber": 5,
    "categoryName": "انگلستان و ایرلند",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.donedeal.ie/",
    "domain": "donedeal.ie",
    "countryCode": "GB",
    "languages": [
      "en"
    ],
    "searchQuery": "site:donedeal.ie (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-5-adverts-ie",
    "name": "Adverts.ie",
    "categoryNumber": 5,
    "categoryName": "انگلستان و ایرلند",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.adverts.ie/",
    "domain": "adverts.ie",
    "countryCode": "GB",
    "languages": [
      "en"
    ],
    "searchQuery": "site:adverts.ie (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-5-gumtree-ireland",
    "name": "Gumtree Ireland",
    "categoryNumber": 5,
    "categoryName": "انگلستان و ایرلند",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.gumtree.ie/",
    "domain": "gumtree.ie",
    "countryCode": "GB",
    "languages": [
      "en"
    ],
    "searchQuery": "site:gumtree.ie (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-6-kleinanzeigen",
    "name": "Kleinanzeigen",
    "categoryNumber": 6,
    "categoryName": "آلمان، اتریش و سوئیس",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.kleinanzeigen.de/",
    "domain": "kleinanzeigen.de",
    "countryCode": "DE",
    "languages": [
      "de"
    ],
    "searchQuery": "site:kleinanzeigen.de (\"webseite erstellen\" OR \"suche webdesigner\" OR \"programmierer gesucht\" OR \"homepage erstellen\")"
  },
  {
    "id": "b-6-quoka",
    "name": "Quoka",
    "categoryNumber": 6,
    "categoryName": "آلمان، اتریش و سوئیس",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.quoka.de/",
    "domain": "quoka.de",
    "countryCode": "DE",
    "languages": [
      "de"
    ],
    "searchQuery": "site:quoka.de (\"webseite erstellen\" OR \"suche webdesigner\" OR \"programmierer gesucht\" OR \"homepage erstellen\")"
  },
  {
    "id": "b-6-markt-de",
    "name": "Markt.de",
    "categoryNumber": 6,
    "categoryName": "آلمان، اتریش و سوئیس",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.markt.de/",
    "domain": "markt.de",
    "countryCode": "DE",
    "languages": [
      "de"
    ],
    "searchQuery": "site:markt.de (\"webseite erstellen\" OR \"suche webdesigner\" OR \"programmierer gesucht\" OR \"homepage erstellen\")"
  },
  {
    "id": "b-6-dhd24",
    "name": "DHD24",
    "categoryNumber": 6,
    "categoryName": "آلمان، اتریش و سوئیس",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.dhd24.com/",
    "domain": "dhd24.com",
    "countryCode": "DE",
    "languages": [
      "de"
    ],
    "searchQuery": "site:dhd24.com (\"webseite erstellen\" OR \"suche webdesigner\" OR \"programmierer gesucht\" OR \"homepage erstellen\")"
  },
  {
    "id": "b-6-willhaben",
    "name": "Willhaben",
    "categoryNumber": 6,
    "categoryName": "آلمان، اتریش و سوئیس",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.willhaben.at/",
    "domain": "willhaben.at",
    "countryCode": "DE",
    "languages": [
      "de"
    ],
    "searchQuery": "site:willhaben.at (\"webseite erstellen\" OR \"suche webdesigner\" OR \"programmierer gesucht\" OR \"homepage erstellen\")"
  },
  {
    "id": "b-6-tutti",
    "name": "Tutti",
    "categoryNumber": 6,
    "categoryName": "آلمان، اتریش و سوئیس",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.tutti.ch/",
    "domain": "tutti.ch",
    "countryCode": "DE",
    "languages": [
      "de"
    ],
    "searchQuery": "site:tutti.ch (\"webseite erstellen\" OR \"suche webdesigner\" OR \"programmierer gesucht\" OR \"homepage erstellen\")"
  },
  {
    "id": "b-6-anibis",
    "name": "Anibis",
    "categoryNumber": 6,
    "categoryName": "آلمان، اتریش و سوئیس",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.anibis.ch/",
    "domain": "anibis.ch",
    "countryCode": "DE",
    "languages": [
      "de"
    ],
    "searchQuery": "site:anibis.ch (\"webseite erstellen\" OR \"suche webdesigner\" OR \"programmierer gesucht\" OR \"homepage erstellen\")"
  },
  {
    "id": "b-6-ricardo",
    "name": "Ricardo",
    "categoryNumber": 6,
    "categoryName": "آلمان، اتریش و سوئیس",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.ricardo.ch/",
    "domain": "ricardo.ch",
    "countryCode": "DE",
    "languages": [
      "de"
    ],
    "searchQuery": "site:ricardo.ch (\"webseite erstellen\" OR \"suche webdesigner\" OR \"programmierer gesucht\" OR \"homepage erstellen\")"
  },
  {
    "id": "b-6-immobilienscout24",
    "name": "ImmobilienScout24",
    "categoryNumber": 6,
    "categoryName": "آلمان، اتریش و سوئیس",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.immoscout24.de/",
    "domain": "immoscout24.de",
    "countryCode": "DE",
    "languages": [
      "de"
    ],
    "searchQuery": "site:immoscout24.de (\"webseite erstellen\" OR \"suche webdesigner\" OR \"programmierer gesucht\" OR \"homepage erstellen\")"
  },
  {
    "id": "b-7-leboncoin",
    "name": "Leboncoin",
    "categoryNumber": 7,
    "categoryName": "فرانسه و بلژیک",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.leboncoin.fr/",
    "domain": "leboncoin.fr",
    "countryCode": "FR",
    "languages": [
      "fr"
    ],
    "searchQuery": "site:leboncoin.fr (\"cherche développeur web\" OR \"besoin d'un site web\" OR \"création de site internet\")"
  },
  {
    "id": "b-7-paruvendu",
    "name": "ParuVendu",
    "categoryNumber": 7,
    "categoryName": "فرانسه و بلژیک",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.paruvendu.fr/",
    "domain": "paruvendu.fr",
    "countryCode": "FR",
    "languages": [
      "fr"
    ],
    "searchQuery": "site:paruvendu.fr (\"cherche développeur web\" OR \"besoin d'un site web\" OR \"création de site internet\")"
  },
  {
    "id": "b-7-topannonces",
    "name": "TopAnnonces",
    "categoryNumber": 7,
    "categoryName": "فرانسه و بلژیک",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.topannonces.fr/",
    "domain": "topannonces.fr",
    "countryCode": "FR",
    "languages": [
      "fr"
    ],
    "searchQuery": "site:topannonces.fr (\"cherche développeur web\" OR \"besoin d'un site web\" OR \"création de site internet\")"
  },
  {
    "id": "b-7-vivastreet",
    "name": "Vivastreet",
    "categoryNumber": 7,
    "categoryName": "فرانسه و بلژیک",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.vivastreet.com/",
    "domain": "vivastreet.com",
    "countryCode": "FR",
    "languages": [
      "fr"
    ],
    "searchQuery": "site:vivastreet.com (\"cherche développeur web\" OR \"besoin d'un site web\" OR \"création de site internet\")"
  },
  {
    "id": "b-7-petite-annonce",
    "name": "Petite Annonce",
    "categoryNumber": 7,
    "categoryName": "فرانسه و بلژیک",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.petiteannonce.fr/",
    "domain": "petiteannonce.fr",
    "countryCode": "FR",
    "languages": [
      "fr"
    ],
    "searchQuery": "site:petiteannonce.fr (\"cherche développeur web\" OR \"besoin d'un site web\" OR \"création de site internet\")"
  },
  {
    "id": "b-7-2ememain",
    "name": "2ememain",
    "categoryNumber": 7,
    "categoryName": "فرانسه و بلژیک",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.2ememain.be/",
    "domain": "2ememain.be",
    "countryCode": "FR",
    "languages": [
      "fr"
    ],
    "searchQuery": "site:2ememain.be (\"cherche développeur web\" OR \"besoin d'un site web\" OR \"création de site internet\")"
  },
  {
    "id": "b-7-2dehands",
    "name": "2dehands",
    "categoryNumber": 7,
    "categoryName": "فرانسه و بلژیک",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.2dehands.be/",
    "domain": "2dehands.be",
    "countryCode": "FR",
    "languages": [
      "fr"
    ],
    "searchQuery": "site:2dehands.be (\"cherche développeur web\" OR \"besoin d'un site web\" OR \"création de site internet\")"
  },
  {
    "id": "b-7-immoweb",
    "name": "Immoweb",
    "categoryNumber": 7,
    "categoryName": "فرانسه و بلژیک",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.immoweb.be/",
    "domain": "immoweb.be",
    "countryCode": "FR",
    "languages": [
      "fr"
    ],
    "searchQuery": "site:immoweb.be (\"cherche développeur web\" OR \"besoin d'un site web\" OR \"création de site internet\")"
  },
  {
    "id": "b-8-marktplaats",
    "name": "Marktplaats",
    "categoryNumber": 8,
    "categoryName": "هلند و لوکزامبورگ",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.marktplaats.nl/",
    "domain": "marktplaats.nl",
    "countryCode": "NL",
    "languages": [
      "nl"
    ],
    "searchQuery": "site:marktplaats.nl (\"website laten maken\" OR \"webdesigner gezocht\" OR \"programmeur gezocht\")"
  },
  {
    "id": "b-8-speurders",
    "name": "Speurders",
    "categoryNumber": 8,
    "categoryName": "هلند و لوکزامبورگ",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.speurders.nl/",
    "domain": "speurders.nl",
    "countryCode": "NL",
    "languages": [
      "nl"
    ],
    "searchQuery": "site:speurders.nl (\"website laten maken\" OR \"webdesigner gezocht\" OR \"programmeur gezocht\")"
  },
  {
    "id": "b-8-2dehands",
    "name": "2dehands",
    "categoryNumber": 8,
    "categoryName": "هلند و لوکزامبورگ",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.2dehands.nl/",
    "domain": "2dehands.nl",
    "countryCode": "NL",
    "languages": [
      "nl"
    ],
    "searchQuery": "site:2dehands.nl (\"website laten maken\" OR \"webdesigner gezocht\" OR \"programmeur gezocht\")"
  },
  {
    "id": "b-8-kapaza",
    "name": "Kapaza",
    "categoryNumber": 8,
    "categoryName": "هلند و لوکزامبورگ",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.kapaza.be/",
    "domain": "kapaza.be",
    "countryCode": "NL",
    "languages": [
      "nl"
    ],
    "searchQuery": "site:kapaza.be (\"website laten maken\" OR \"webdesigner gezocht\" OR \"programmeur gezocht\")"
  },
  {
    "id": "b-8-tweedehands",
    "name": "Tweedehands",
    "categoryNumber": 8,
    "categoryName": "هلند و لوکزامبورگ",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.tweedehands.net/",
    "domain": "tweedehands.net",
    "countryCode": "NL",
    "languages": [
      "nl"
    ],
    "searchQuery": "site:tweedehands.net (\"website laten maken\" OR \"webdesigner gezocht\" OR \"programmeur gezocht\")"
  },
  {
    "id": "b-8-annonces-lu",
    "name": "Annonces.lu",
    "categoryNumber": 8,
    "categoryName": "هلند و لوکزامبورگ",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.annonces.lu/",
    "domain": "annonces.lu",
    "countryCode": "NL",
    "languages": [
      "nl"
    ],
    "searchQuery": "site:annonces.lu (\"website laten maken\" OR \"webdesigner gezocht\" OR \"programmeur gezocht\")"
  },
  {
    "id": "b-9-milanuncios",
    "name": "Milanuncios",
    "categoryNumber": 9,
    "categoryName": "اسپانیا و پرتغال",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.milanuncios.com/",
    "domain": "milanuncios.com",
    "countryCode": "ES",
    "languages": [
      "es",
      "pt"
    ],
    "searchQuery": "site:milanuncios.com (\"necesito pagina web\" OR \"busco desarrollador web\" OR \"busco programador\" OR \"preciso de um site\")"
  },
  {
    "id": "b-9-wallapop",
    "name": "Wallapop",
    "categoryNumber": 9,
    "categoryName": "اسپانیا و پرتغال",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://es.wallapop.com/",
    "domain": "es.wallapop.com",
    "countryCode": "ES",
    "languages": [
      "es",
      "pt"
    ],
    "searchQuery": "site:es.wallapop.com (\"necesito pagina web\" OR \"busco desarrollador web\" OR \"busco programador\" OR \"preciso de um site\")"
  },
  {
    "id": "b-9-vibbo",
    "name": "Vibbo",
    "categoryNumber": 9,
    "categoryName": "اسپانیا و پرتغال",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.vibbo.com/",
    "domain": "vibbo.com",
    "countryCode": "ES",
    "languages": [
      "es",
      "pt"
    ],
    "searchQuery": "site:vibbo.com (\"necesito pagina web\" OR \"busco desarrollador web\" OR \"busco programador\" OR \"preciso de um site\")"
  },
  {
    "id": "b-9-tabl-n-de-anuncios",
    "name": "Tablón de Anuncios",
    "categoryNumber": 9,
    "categoryName": "اسپانیا و پرتغال",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.tablondeanuncios.com/",
    "domain": "tablondeanuncios.com",
    "countryCode": "ES",
    "languages": [
      "es",
      "pt"
    ],
    "searchQuery": "site:tablondeanuncios.com (\"necesito pagina web\" OR \"busco desarrollador web\" OR \"busco programador\" OR \"preciso de um site\")"
  },
  {
    "id": "b-9-coches-net",
    "name": "Coches.net",
    "categoryNumber": 9,
    "categoryName": "اسپانیا و پرتغال",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.coches.net/",
    "domain": "coches.net",
    "countryCode": "ES",
    "languages": [
      "es",
      "pt"
    ],
    "searchQuery": "site:coches.net (\"necesito pagina web\" OR \"busco desarrollador web\" OR \"busco programador\" OR \"preciso de um site\")"
  },
  {
    "id": "b-9-olx-portugal",
    "name": "OLX Portugal",
    "categoryNumber": 9,
    "categoryName": "اسپانیا و پرتغال",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.olx.pt/",
    "domain": "olx.pt",
    "countryCode": "ES",
    "languages": [
      "es",
      "pt"
    ],
    "searchQuery": "site:olx.pt (\"necesito pagina web\" OR \"busco desarrollador web\" OR \"busco programador\" OR \"preciso de um site\")"
  },
  {
    "id": "b-9-custojusto",
    "name": "CustoJusto",
    "categoryNumber": 9,
    "categoryName": "اسپانیا و پرتغال",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.custojusto.pt/",
    "domain": "custojusto.pt",
    "countryCode": "ES",
    "languages": [
      "es",
      "pt"
    ],
    "searchQuery": "site:custojusto.pt (\"necesito pagina web\" OR \"busco desarrollador web\" OR \"busco programador\" OR \"preciso de um site\")"
  },
  {
    "id": "b-9-ocasi-o",
    "name": "Ocasião",
    "categoryNumber": 9,
    "categoryName": "اسپانیا و پرتغال",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.ocasiao.pt/",
    "domain": "ocasiao.pt",
    "countryCode": "ES",
    "languages": [
      "es",
      "pt"
    ],
    "searchQuery": "site:ocasiao.pt (\"necesito pagina web\" OR \"busco desarrollador web\" OR \"busco programador\" OR \"preciso de um site\")"
  },
  {
    "id": "b-10-subito",
    "name": "Subito",
    "categoryNumber": 10,
    "categoryName": "ایتالیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.subito.it/",
    "domain": "subito.it",
    "countryCode": "IT",
    "languages": [
      "it"
    ],
    "searchQuery": "site:subito.it (\"cerco sviluppatore web\" OR \"realizzazione sito web\" OR \"creazione sito\")"
  },
  {
    "id": "b-10-bakeca",
    "name": "Bakeca",
    "categoryNumber": 10,
    "categoryName": "ایتالیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.bakeca.it/",
    "domain": "bakeca.it",
    "countryCode": "IT",
    "languages": [
      "it"
    ],
    "searchQuery": "site:bakeca.it (\"cerco sviluppatore web\" OR \"realizzazione sito web\" OR \"creazione sito\")"
  },
  {
    "id": "b-10-kijiji-italy",
    "name": "Kijiji Italy",
    "categoryNumber": 10,
    "categoryName": "ایتالیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.kijiji.it/",
    "domain": "kijiji.it",
    "countryCode": "IT",
    "languages": [
      "it"
    ],
    "searchQuery": "site:kijiji.it (\"cerco sviluppatore web\" OR \"realizzazione sito web\" OR \"creazione sito\")"
  },
  {
    "id": "b-10-annunci",
    "name": "Annunci",
    "categoryNumber": 10,
    "categoryName": "ایتالیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.annunci.net/",
    "domain": "annunci.net",
    "countryCode": "IT",
    "languages": [
      "it"
    ],
    "searchQuery": "site:annunci.net (\"cerco sviluppatore web\" OR \"realizzazione sito web\" OR \"creazione sito\")"
  },
  {
    "id": "b-10-secondamano",
    "name": "Secondamano",
    "categoryNumber": 10,
    "categoryName": "ایتالیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.secondamano.it/",
    "domain": "secondamano.it",
    "countryCode": "IT",
    "languages": [
      "it"
    ],
    "searchQuery": "site:secondamano.it (\"cerco sviluppatore web\" OR \"realizzazione sito web\" OR \"creazione sito\")"
  },
  {
    "id": "b-11-blocket-sweden",
    "name": "Blocket Sweden",
    "categoryNumber": 11,
    "categoryName": "کشورهای اسکاندیناوی",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.blocket.se/",
    "domain": "blocket.se",
    "countryCode": "SE",
    "languages": [
      "sv",
      "da",
      "no",
      "fi"
    ],
    "searchQuery": "site:blocket.se (\"webbutvecklare\" OR \"bygga hemsida\" OR \"søker webutvikler\" OR \"nettsted\")"
  },
  {
    "id": "b-11-dba-denmark",
    "name": "DBA Denmark",
    "categoryNumber": 11,
    "categoryName": "کشورهای اسکاندیناوی",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.dba.dk/",
    "domain": "dba.dk",
    "countryCode": "SE",
    "languages": [
      "sv",
      "da",
      "no",
      "fi"
    ],
    "searchQuery": "site:dba.dk (\"webbutvecklare\" OR \"bygga hemsida\" OR \"søker webutvikler\" OR \"nettsted\")"
  },
  {
    "id": "b-11-guloggratis",
    "name": "GulogGratis",
    "categoryNumber": 11,
    "categoryName": "کشورهای اسکاندیناوی",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.guloggratis.dk/",
    "domain": "guloggratis.dk",
    "countryCode": "SE",
    "languages": [
      "sv",
      "da",
      "no",
      "fi"
    ],
    "searchQuery": "site:guloggratis.dk (\"webbutvecklare\" OR \"bygga hemsida\" OR \"søker webutvikler\" OR \"nettsted\")"
  },
  {
    "id": "b-11-finn-norway",
    "name": "FINN Norway",
    "categoryNumber": 11,
    "categoryName": "کشورهای اسکاندیناوی",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.finn.no/",
    "domain": "finn.no",
    "countryCode": "SE",
    "languages": [
      "sv",
      "da",
      "no",
      "fi"
    ],
    "searchQuery": "site:finn.no (\"webbutvecklare\" OR \"bygga hemsida\" OR \"søker webutvikler\" OR \"nettsted\")"
  },
  {
    "id": "b-11-tori-finland",
    "name": "Tori Finland",
    "categoryNumber": 11,
    "categoryName": "کشورهای اسکاندیناوی",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.tori.fi/",
    "domain": "tori.fi",
    "countryCode": "SE",
    "languages": [
      "sv",
      "da",
      "no",
      "fi"
    ],
    "searchQuery": "site:tori.fi (\"webbutvecklare\" OR \"bygga hemsida\" OR \"søker webutvikler\" OR \"nettsted\")"
  },
  {
    "id": "b-11-nettiauto",
    "name": "Nettiauto",
    "categoryNumber": 11,
    "categoryName": "کشورهای اسکاندیناوی",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.nettiauto.com/",
    "domain": "nettiauto.com",
    "countryCode": "SE",
    "languages": [
      "sv",
      "da",
      "no",
      "fi"
    ],
    "searchQuery": "site:nettiauto.com (\"webbutvecklare\" OR \"bygga hemsida\" OR \"søker webutvikler\" OR \"nettsted\")"
  },
  {
    "id": "b-11-nettimarkkina",
    "name": "Nettimarkkina",
    "categoryNumber": 11,
    "categoryName": "کشورهای اسکاندیناوی",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.nettimarkkina.com/",
    "domain": "nettimarkkina.com",
    "countryCode": "SE",
    "languages": [
      "sv",
      "da",
      "no",
      "fi"
    ],
    "searchQuery": "site:nettimarkkina.com (\"webbutvecklare\" OR \"bygga hemsida\" OR \"søker webutvikler\" OR \"nettsted\")"
  },
  {
    "id": "b-12-olx-poland",
    "name": "OLX Poland",
    "categoryNumber": 12,
    "categoryName": "اروپای شرقی و مرکزی",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.olx.pl/",
    "domain": "olx.pl",
    "countryCode": "PL",
    "languages": [
      "pl",
      "ro",
      "ru",
      "uk",
      "cs",
      "hu"
    ],
    "searchQuery": "site:olx.pl (\"szukam programisty\" OR \"tworzenie stron\" OR \"caut programator\" OR \"нужен сайт\")"
  },
  {
    "id": "b-12-otodom",
    "name": "Otodom",
    "categoryNumber": 12,
    "categoryName": "اروپای شرقی و مرکزی",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.otodom.pl/",
    "domain": "otodom.pl",
    "countryCode": "PL",
    "languages": [
      "pl",
      "ro",
      "ru",
      "uk",
      "cs",
      "hu"
    ],
    "searchQuery": "site:otodom.pl (\"szukam programisty\" OR \"tworzenie stron\" OR \"caut programator\" OR \"нужен сайт\")"
  },
  {
    "id": "b-12-allegro",
    "name": "Allegro",
    "categoryNumber": 12,
    "categoryName": "اروپای شرقی و مرکزی",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.allegro.pl/",
    "domain": "allegro.pl",
    "countryCode": "PL",
    "languages": [
      "pl",
      "ro",
      "ru",
      "uk",
      "cs",
      "hu"
    ],
    "searchQuery": "site:allegro.pl (\"szukam programisty\" OR \"tworzenie stron\" OR \"caut programator\" OR \"нужен сайт\")"
  },
  {
    "id": "b-12-olx-romania",
    "name": "OLX Romania",
    "categoryNumber": 12,
    "categoryName": "اروپای شرقی و مرکزی",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.olx.ro/",
    "domain": "olx.ro",
    "countryCode": "PL",
    "languages": [
      "pl",
      "ro",
      "ru",
      "uk",
      "cs",
      "hu"
    ],
    "searchQuery": "site:olx.ro (\"szukam programisty\" OR \"tworzenie stron\" OR \"caut programator\" OR \"нужен сайт\")"
  },
  {
    "id": "b-12-publi24",
    "name": "Publi24",
    "categoryNumber": 12,
    "categoryName": "اروپای شرقی و مرکزی",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.publi24.ro/",
    "domain": "publi24.ro",
    "countryCode": "PL",
    "languages": [
      "pl",
      "ro",
      "ru",
      "uk",
      "cs",
      "hu"
    ],
    "searchQuery": "site:publi24.ro (\"szukam programisty\" OR \"tworzenie stron\" OR \"caut programator\" OR \"нужен сайт\")"
  },
  {
    "id": "b-12-olx-bulgaria",
    "name": "OLX Bulgaria",
    "categoryNumber": 12,
    "categoryName": "اروپای شرقی و مرکزی",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.olx.bg/",
    "domain": "olx.bg",
    "countryCode": "PL",
    "languages": [
      "pl",
      "ro",
      "ru",
      "uk",
      "cs",
      "hu"
    ],
    "searchQuery": "site:olx.bg (\"szukam programisty\" OR \"tworzenie stron\" OR \"caut programator\" OR \"нужен сайт\")"
  },
  {
    "id": "b-12-bazar-bg",
    "name": "Bazar.bg",
    "categoryNumber": 12,
    "categoryName": "اروپای شرقی و مرکزی",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.bazar.bg/",
    "domain": "bazar.bg",
    "countryCode": "PL",
    "languages": [
      "pl",
      "ro",
      "ru",
      "uk",
      "cs",
      "hu"
    ],
    "searchQuery": "site:bazar.bg (\"szukam programisty\" OR \"tworzenie stron\" OR \"caut programator\" OR \"нужен сайт\")"
  },
  {
    "id": "b-12-olx-ukraine",
    "name": "OLX Ukraine",
    "categoryNumber": 12,
    "categoryName": "اروپای شرقی و مرکزی",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.olx.ua/",
    "domain": "olx.ua",
    "countryCode": "PL",
    "languages": [
      "pl",
      "ro",
      "ru",
      "uk",
      "cs",
      "hu"
    ],
    "searchQuery": "site:olx.ua (\"szukam programisty\" OR \"tworzenie stron\" OR \"caut programator\" OR \"нужен сайт\")"
  },
  {
    "id": "b-12-ria",
    "name": "RIA",
    "categoryNumber": 12,
    "categoryName": "اروپای شرقی و مرکزی",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.ria.com/",
    "domain": "ria.com",
    "countryCode": "PL",
    "languages": [
      "pl",
      "ro",
      "ru",
      "uk",
      "cs",
      "hu"
    ],
    "searchQuery": "site:ria.com (\"szukam programisty\" OR \"tworzenie stron\" OR \"caut programator\" OR \"нужен сайт\")"
  },
  {
    "id": "b-12-avito-russia",
    "name": "Avito Russia",
    "categoryNumber": 12,
    "categoryName": "اروپای شرقی و مرکزی",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.avito.ru/",
    "domain": "avito.ru",
    "countryCode": "PL",
    "languages": [
      "pl",
      "ro",
      "ru",
      "uk",
      "cs",
      "hu"
    ],
    "searchQuery": "site:avito.ru (\"szukam programisty\" OR \"tworzenie stron\" OR \"caut programator\" OR \"нужен сайт\")"
  },
  {
    "id": "b-12-youla",
    "name": "Youla",
    "categoryNumber": 12,
    "categoryName": "اروپای شرقی و مرکزی",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.youla.ru/",
    "domain": "youla.ru",
    "countryCode": "PL",
    "languages": [
      "pl",
      "ro",
      "ru",
      "uk",
      "cs",
      "hu"
    ],
    "searchQuery": "site:youla.ru (\"szukam programisty\" OR \"tworzenie stron\" OR \"caut programator\" OR \"нужен сайт\")"
  },
  {
    "id": "b-12-slando",
    "name": "Slando",
    "categoryNumber": 12,
    "categoryName": "اروپای شرقی و مرکزی",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.slando.sk/",
    "domain": "slando.sk",
    "countryCode": "PL",
    "languages": [
      "pl",
      "ro",
      "ru",
      "uk",
      "cs",
      "hu"
    ],
    "searchQuery": "site:slando.sk (\"szukam programisty\" OR \"tworzenie stron\" OR \"caut programator\" OR \"нужен сайт\")"
  },
  {
    "id": "b-12-bazos-czech",
    "name": "Bazos Czech",
    "categoryNumber": 12,
    "categoryName": "اروپای شرقی و مرکزی",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.bazos.cz/",
    "domain": "bazos.cz",
    "countryCode": "PL",
    "languages": [
      "pl",
      "ro",
      "ru",
      "uk",
      "cs",
      "hu"
    ],
    "searchQuery": "site:bazos.cz (\"szukam programisty\" OR \"tworzenie stron\" OR \"caut programator\" OR \"нужен сайт\")"
  },
  {
    "id": "b-12-sbazar",
    "name": "Sbazar",
    "categoryNumber": 12,
    "categoryName": "اروپای شرقی و مرکزی",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.sbazar.cz/",
    "domain": "sbazar.cz",
    "countryCode": "PL",
    "languages": [
      "pl",
      "ro",
      "ru",
      "uk",
      "cs",
      "hu"
    ],
    "searchQuery": "site:sbazar.cz (\"szukam programisty\" OR \"tworzenie stron\" OR \"caut programator\" OR \"нужен сайт\")"
  },
  {
    "id": "b-12-bazos-slovakia",
    "name": "Bazos Slovakia",
    "categoryNumber": 12,
    "categoryName": "اروپای شرقی و مرکزی",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.bazos.sk/",
    "domain": "bazos.sk",
    "countryCode": "PL",
    "languages": [
      "pl",
      "ro",
      "ru",
      "uk",
      "cs",
      "hu"
    ],
    "searchQuery": "site:bazos.sk (\"szukam programisty\" OR \"tworzenie stron\" OR \"caut programator\" OR \"нужен сайт\")"
  },
  {
    "id": "b-12-j-fog-s-hungary",
    "name": "Jófogás Hungary",
    "categoryNumber": 12,
    "categoryName": "اروپای شرقی و مرکزی",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.jofogas.hu/",
    "domain": "jofogas.hu",
    "countryCode": "PL",
    "languages": [
      "pl",
      "ro",
      "ru",
      "uk",
      "cs",
      "hu"
    ],
    "searchQuery": "site:jofogas.hu (\"szukam programisty\" OR \"tworzenie stron\" OR \"caut programator\" OR \"нужен сайт\")"
  },
  {
    "id": "b-12-haszn-ltaut",
    "name": "Használtautó",
    "categoryNumber": 12,
    "categoryName": "اروپای شرقی و مرکزی",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.hasznaltauto.hu/",
    "domain": "hasznaltauto.hu",
    "countryCode": "PL",
    "languages": [
      "pl",
      "ro",
      "ru",
      "uk",
      "cs",
      "hu"
    ],
    "searchQuery": "site:hasznaltauto.hu (\"szukam programisty\" OR \"tworzenie stron\" OR \"caut programator\" OR \"нужен сайт\")"
  },
  {
    "id": "b-12-nju-kalo-croatia",
    "name": "Njuškalo Croatia",
    "categoryNumber": 12,
    "categoryName": "اروپای شرقی و مرکزی",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.njuškalo.hr/",
    "domain": "xn--njukalo-sqb.hr",
    "countryCode": "PL",
    "languages": [
      "pl",
      "ro",
      "ru",
      "uk",
      "cs",
      "hu"
    ],
    "searchQuery": "site:xn--njukalo-sqb.hr (\"szukam programisty\" OR \"tworzenie stron\" OR \"caut programator\" OR \"нужен сайт\")"
  },
  {
    "id": "b-12-kupujemprodajem-serbia",
    "name": "KupujemProdajem Serbia",
    "categoryNumber": 12,
    "categoryName": "اروپای شرقی و مرکزی",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.kupujemprodajem.com/",
    "domain": "kupujemprodajem.com",
    "countryCode": "PL",
    "languages": [
      "pl",
      "ro",
      "ru",
      "uk",
      "cs",
      "hu"
    ],
    "searchQuery": "site:kupujemprodajem.com (\"szukam programisty\" OR \"tworzenie stron\" OR \"caut programator\" OR \"нужен сайт\")"
  },
  {
    "id": "b-12-pazar3-macedonia",
    "name": "Pazar3 Macedonia",
    "categoryNumber": 12,
    "categoryName": "اروپای شرقی و مرکزی",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.pazar3.mk/",
    "domain": "pazar3.mk",
    "countryCode": "PL",
    "languages": [
      "pl",
      "ro",
      "ru",
      "uk",
      "cs",
      "hu"
    ],
    "searchQuery": "site:pazar3.mk (\"szukam programisty\" OR \"tworzenie stron\" OR \"caut programator\" OR \"нужен сайт\")"
  },
  {
    "id": "b-12-olx-bosnia",
    "name": "OLX Bosnia",
    "categoryNumber": 12,
    "categoryName": "اروپای شرقی و مرکزی",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.olx.ba/",
    "domain": "olx.ba",
    "countryCode": "PL",
    "languages": [
      "pl",
      "ro",
      "ru",
      "uk",
      "cs",
      "hu"
    ],
    "searchQuery": "site:olx.ba (\"szukam programisty\" OR \"tworzenie stron\" OR \"caut programator\" OR \"нужен сайт\")"
  },
  {
    "id": "b-13-sahibinden",
    "name": "Sahibinden",
    "categoryNumber": 13,
    "categoryName": "ترکیه و خاورمیانه",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.sahibinden.com/",
    "domain": "sahibinden.com",
    "countryCode": "TR",
    "languages": [
      "tr",
      "ar"
    ],
    "searchQuery": "site:sahibinden.com/ilan \"web tasarım\" OR \"web sitesi\""
  },
  {
    "id": "b-13-letgo",
    "name": "Letgo",
    "categoryNumber": 13,
    "categoryName": "ترکیه و خاورمیانه",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.letgo.com/",
    "domain": "letgo.com",
    "countryCode": "TR",
    "languages": [
      "tr",
      "ar"
    ],
    "searchQuery": "site:letgo.com (\"web tasarım\" OR \"مطلوب تصميم موقع\" OR \"مطلوب مبرمج\" OR \"web sitesi yaptırmak\")"
  },
  {
    "id": "b-13-arabam",
    "name": "Arabam",
    "categoryNumber": 13,
    "categoryName": "ترکیه و خاورمیانه",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.arabam.com/",
    "domain": "arabam.com",
    "countryCode": "TR",
    "languages": [
      "tr",
      "ar"
    ],
    "searchQuery": "site:arabam.com (\"web tasarım\" OR \"مطلوب تصميم موقع\" OR \"مطلوب مبرمج\" OR \"web sitesi yaptırmak\")"
  },
  {
    "id": "b-13-dubizzle",
    "name": "Dubizzle",
    "categoryNumber": 13,
    "categoryName": "ترکیه و خاورمیانه",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.dubizzle.com/",
    "domain": "dubizzle.com",
    "countryCode": "TR",
    "languages": [
      "tr",
      "ar"
    ],
    "searchQuery": "site:dubizzle.com (\"web tasarım\" OR \"مطلوب تصميم موقع\" OR \"مطلوب مبرمج\" OR \"web sitesi yaptırmak\")"
  },
  {
    "id": "b-13-dubizzle-egypt",
    "name": "Dubizzle Egypt",
    "categoryNumber": 13,
    "categoryName": "ترکیه و خاورمیانه",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.dubizzle.com.eg/",
    "domain": "dubizzle.com.eg",
    "countryCode": "TR",
    "languages": [
      "tr",
      "ar"
    ],
    "searchQuery": "site:dubizzle.com.eg (\"web tasarım\" OR \"مطلوب تصميم موقع\" OR \"مطلوب مبرمج\" OR \"web sitesi yaptırmak\")"
  },
  {
    "id": "b-13-dubizzle-saudi-arabia",
    "name": "Dubizzle Saudi Arabia",
    "categoryNumber": 13,
    "categoryName": "ترکیه و خاورمیانه",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.dubizzle.sa/",
    "domain": "dubizzle.sa",
    "countryCode": "TR",
    "languages": [
      "tr",
      "ar"
    ],
    "searchQuery": "site:dubizzle.sa (\"web tasarım\" OR \"مطلوب تصميم موقع\" OR \"مطلوب مبرمج\" OR \"web sitesi yaptırmak\")"
  },
  {
    "id": "b-13-dubizzle-bahrain",
    "name": "Dubizzle Bahrain",
    "categoryNumber": 13,
    "categoryName": "ترکیه و خاورمیانه",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.dubizzle.com.bh/",
    "domain": "dubizzle.com.bh",
    "countryCode": "TR",
    "languages": [
      "tr",
      "ar"
    ],
    "searchQuery": "site:dubizzle.com.bh (\"web tasarım\" OR \"مطلوب تصميم موقع\" OR \"مطلوب مبرمج\" OR \"web sitesi yaptırmak\")"
  },
  {
    "id": "b-13-opensooq",
    "name": "OpenSooq",
    "categoryNumber": 13,
    "categoryName": "ترکیه و خاورمیانه",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.opensooq.com/",
    "domain": "opensooq.com",
    "countryCode": "TR",
    "languages": [
      "tr",
      "ar"
    ],
    "searchQuery": "site:opensooq.com (\"web tasarım\" OR \"مطلوب تصميم موقع\" OR \"مطلوب مبرمج\" OR \"web sitesi yaptırmak\")"
  },
  {
    "id": "b-13-olx-egypt",
    "name": "OLX Egypt",
    "categoryNumber": 13,
    "categoryName": "ترکیه و خاورمیانه",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.olx.com.eg/",
    "domain": "olx.com.eg",
    "countryCode": "TR",
    "languages": [
      "tr",
      "ar"
    ],
    "searchQuery": "site:olx.com.eg (\"web tasarım\" OR \"مطلوب تصميم موقع\" OR \"مطلوب مبرمج\" OR \"web sitesi yaptırmak\")"
  },
  {
    "id": "b-13-olx-lebanon",
    "name": "OLX Lebanon",
    "categoryNumber": 13,
    "categoryName": "ترکیه و خاورمیانه",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.olx.com.lb/",
    "domain": "olx.com.lb",
    "countryCode": "TR",
    "languages": [
      "tr",
      "ar"
    ],
    "searchQuery": "site:olx.com.lb (\"web tasarım\" OR \"مطلوب تصميم موقع\" OR \"مطلوب مبرمج\" OR \"web sitesi yaptırmak\")"
  },
  {
    "id": "b-13-expatriates",
    "name": "Expatriates",
    "categoryNumber": 13,
    "categoryName": "ترکیه و خاورمیانه",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.expatriates.com/",
    "domain": "expatriates.com",
    "countryCode": "TR",
    "languages": [
      "tr",
      "ar"
    ],
    "searchQuery": "site:expatriates.com (\"web tasarım\" OR \"مطلوب تصميم موقع\" OR \"مطلوب مبرمج\" OR \"web sitesi yaptırmak\")"
  },
  {
    "id": "b-13-bayut",
    "name": "Bayut",
    "categoryNumber": 13,
    "categoryName": "ترکیه و خاورمیانه",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.bayut.com/",
    "domain": "bayut.com",
    "countryCode": "TR",
    "languages": [
      "tr",
      "ar"
    ],
    "searchQuery": "site:bayut.com (\"web tasarım\" OR \"مطلوب تصميم موقع\" OR \"مطلوب مبرمج\" OR \"web sitesi yaptırmak\")"
  },
  {
    "id": "b-13-property-finder",
    "name": "Property Finder",
    "categoryNumber": 13,
    "categoryName": "ترکیه و خاورمیانه",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.propertyfinder.ae/",
    "domain": "propertyfinder.ae",
    "countryCode": "TR",
    "languages": [
      "tr",
      "ar"
    ],
    "searchQuery": "site:propertyfinder.ae (\"web tasarım\" OR \"مطلوب تصميم موقع\" OR \"مطلوب مبرمج\" OR \"web sitesi yaptırmak\")"
  },
  {
    "id": "b-13-mourjan",
    "name": "Mourjan",
    "categoryNumber": 13,
    "categoryName": "ترکیه و خاورمیانه",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.mourjan.com/",
    "domain": "mourjan.com",
    "countryCode": "TR",
    "languages": [
      "tr",
      "ar"
    ],
    "searchQuery": "site:mourjan.com (\"web tasarım\" OR \"مطلوب تصميم موقع\" OR \"مطلوب مبرمج\" OR \"web sitesi yaptırmak\")"
  },
  {
    "id": "b-13-qatar-living",
    "name": "Qatar Living",
    "categoryNumber": 13,
    "categoryName": "ترکیه و خاورمیانه",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.qatar-living.com/",
    "domain": "qatar-living.com",
    "countryCode": "TR",
    "languages": [
      "tr",
      "ar"
    ],
    "searchQuery": "site:qatar-living.com (\"web tasarım\" OR \"مطلوب تصميم موقع\" OR \"مطلوب مبرمج\" OR \"web sitesi yaptırmak\")"
  },
  {
    "id": "b-13-dubizzle-qatar",
    "name": "Dubizzle Qatar",
    "categoryNumber": 13,
    "categoryName": "ترکیه و خاورمیانه",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.dubizzle.qa/",
    "domain": "dubizzle.qa",
    "countryCode": "TR",
    "languages": [
      "tr",
      "ar"
    ],
    "searchQuery": "site:dubizzle.qa (\"web tasarım\" OR \"مطلوب تصميم موقع\" OR \"مطلوب مبرمج\" OR \"web sitesi yaptırmak\")"
  },
  {
    "id": "b-13-dubizzle-kuwait",
    "name": "Dubizzle Kuwait",
    "categoryNumber": 13,
    "categoryName": "ترکیه و خاورمیانه",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.dubizzle.com.kw/",
    "domain": "dubizzle.com.kw",
    "countryCode": "TR",
    "languages": [
      "tr",
      "ar"
    ],
    "searchQuery": "site:dubizzle.com.kw (\"web tasarım\" OR \"مطلوب تصميم موقع\" OR \"مطلوب مبرمج\" OR \"web sitesi yaptırmak\")"
  },
  {
    "id": "b-14-olx-india",
    "name": "OLX India",
    "categoryNumber": 14,
    "categoryName": "آسیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.olx.in/",
    "domain": "olx.in",
    "countryCode": "AS",
    "languages": [
      "en",
      "ja",
      "ko",
      "zh",
      "hi"
    ],
    "searchQuery": "site:olx.in (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-14-quikr-india",
    "name": "Quikr India",
    "categoryNumber": 14,
    "categoryName": "آسیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.quikr.com/",
    "domain": "quikr.com",
    "countryCode": "AS",
    "languages": [
      "en",
      "ja",
      "ko",
      "zh",
      "hi"
    ],
    "searchQuery": "site:quikr.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-14-locanto-india",
    "name": "Locanto India",
    "categoryNumber": 14,
    "categoryName": "آسیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.locanto.in/",
    "domain": "locanto.in",
    "countryCode": "AS",
    "languages": [
      "en",
      "ja",
      "ko",
      "zh",
      "hi"
    ],
    "searchQuery": "site:locanto.in (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-14-click-in",
    "name": "Click.in",
    "categoryNumber": 14,
    "categoryName": "آسیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.click.in/",
    "domain": "click.in",
    "countryCode": "AS",
    "languages": [
      "en",
      "ja",
      "ko",
      "zh",
      "hi"
    ],
    "searchQuery": "site:click.in (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-14-sulekha",
    "name": "Sulekha",
    "categoryNumber": 14,
    "categoryName": "آسیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.sulekha.com/",
    "domain": "sulekha.com",
    "countryCode": "AS",
    "languages": [
      "en",
      "ja",
      "ko",
      "zh",
      "hi"
    ],
    "searchQuery": "site:sulekha.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-14-justdial",
    "name": "Justdial",
    "categoryNumber": 14,
    "categoryName": "آسیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.justdial.com/",
    "domain": "justdial.com",
    "countryCode": "AS",
    "languages": [
      "en",
      "ja",
      "ko",
      "zh",
      "hi"
    ],
    "searchQuery": "site:justdial.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-14-mudah-malaysia",
    "name": "Mudah Malaysia",
    "categoryNumber": 14,
    "categoryName": "آسیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.mudah.my/",
    "domain": "mudah.my",
    "countryCode": "AS",
    "languages": [
      "en",
      "ja",
      "ko",
      "zh",
      "hi"
    ],
    "searchQuery": "site:mudah.my (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-14-carousell",
    "name": "Carousell",
    "categoryNumber": 14,
    "categoryName": "آسیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.carousell.com/",
    "domain": "carousell.com",
    "countryCode": "AS",
    "languages": [
      "en",
      "ja",
      "ko",
      "zh",
      "hi"
    ],
    "searchQuery": "site:carousell.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-14-99-co",
    "name": "99.co",
    "categoryNumber": 14,
    "categoryName": "آسیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.99.co/",
    "domain": "99.co",
    "countryCode": "AS",
    "languages": [
      "en",
      "ja",
      "ko",
      "zh",
      "hi"
    ],
    "searchQuery": "site:99.co (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-14-gumtree-singapore",
    "name": "Gumtree Singapore",
    "categoryNumber": 14,
    "categoryName": "آسیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.gumtree.sg/",
    "domain": "gumtree.sg",
    "countryCode": "AS",
    "languages": [
      "en",
      "ja",
      "ko",
      "zh",
      "hi"
    ],
    "searchQuery": "site:gumtree.sg (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-14-olx-indonesia",
    "name": "OLX Indonesia",
    "categoryNumber": 14,
    "categoryName": "آسیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.olx.co.id/",
    "domain": "olx.co.id",
    "countryCode": "AS",
    "languages": [
      "en",
      "ja",
      "ko",
      "zh",
      "hi"
    ],
    "searchQuery": "site:olx.co.id (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-14-tokopedia",
    "name": "Tokopedia",
    "categoryNumber": 14,
    "categoryName": "آسیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.tokopedia.com/",
    "domain": "tokopedia.com",
    "countryCode": "AS",
    "languages": [
      "en",
      "ja",
      "ko",
      "zh",
      "hi"
    ],
    "searchQuery": "site:tokopedia.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-14-bukalapak",
    "name": "Bukalapak",
    "categoryNumber": 14,
    "categoryName": "آسیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.bukalapak.com/",
    "domain": "bukalapak.com",
    "countryCode": "AS",
    "languages": [
      "en",
      "ja",
      "ko",
      "zh",
      "hi"
    ],
    "searchQuery": "site:bukalapak.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-14-thaisecondhand",
    "name": "ThaiSecondhand",
    "categoryNumber": 14,
    "categoryName": "آسیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.thaisecondhand.com/",
    "domain": "thaisecondhand.com",
    "countryCode": "AS",
    "languages": [
      "en",
      "ja",
      "ko",
      "zh",
      "hi"
    ],
    "searchQuery": "site:thaisecondhand.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-14-kaidee-thailand",
    "name": "Kaidee Thailand",
    "categoryNumber": 14,
    "categoryName": "آسیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.kaidee.com/",
    "domain": "kaidee.com",
    "countryCode": "AS",
    "languages": [
      "en",
      "ja",
      "ko",
      "zh",
      "hi"
    ],
    "searchQuery": "site:kaidee.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-14-olx-pakistan",
    "name": "OLX Pakistan",
    "categoryNumber": 14,
    "categoryName": "آسیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.olx.com.pk/",
    "domain": "olx.com.pk",
    "countryCode": "AS",
    "languages": [
      "en",
      "ja",
      "ko",
      "zh",
      "hi"
    ],
    "searchQuery": "site:olx.com.pk (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-14-zameen",
    "name": "Zameen",
    "categoryNumber": 14,
    "categoryName": "آسیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.zameen.com/",
    "domain": "zameen.com",
    "countryCode": "AS",
    "languages": [
      "en",
      "ja",
      "ko",
      "zh",
      "hi"
    ],
    "searchQuery": "site:zameen.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-14-daraz-pakistan",
    "name": "Daraz Pakistan",
    "categoryNumber": 14,
    "categoryName": "آسیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.daraz.pk/",
    "domain": "daraz.pk",
    "countryCode": "AS",
    "languages": [
      "en",
      "ja",
      "ko",
      "zh",
      "hi"
    ],
    "searchQuery": "site:daraz.pk (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-14-hamrobazar-nepal",
    "name": "Hamrobazar Nepal",
    "categoryNumber": 14,
    "categoryName": "آسیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.hamrobazaar.com/",
    "domain": "hamrobazaar.com",
    "countryCode": "AS",
    "languages": [
      "en",
      "ja",
      "ko",
      "zh",
      "hi"
    ],
    "searchQuery": "site:hamrobazaar.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-14-daraz-bangladesh",
    "name": "Daraz Bangladesh",
    "categoryNumber": 14,
    "categoryName": "آسیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.daraz.com.bd/",
    "domain": "daraz.com.bd",
    "countryCode": "AS",
    "languages": [
      "en",
      "ja",
      "ko",
      "zh",
      "hi"
    ],
    "searchQuery": "site:daraz.com.bd (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-14-bikroy",
    "name": "Bikroy",
    "categoryNumber": 14,
    "categoryName": "آسیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.bikroy.com/",
    "domain": "bikroy.com",
    "countryCode": "AS",
    "languages": [
      "en",
      "ja",
      "ko",
      "zh",
      "hi"
    ],
    "searchQuery": "site:bikroy.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-14-ikman-sri-lanka",
    "name": "Ikman Sri Lanka",
    "categoryNumber": 14,
    "categoryName": "آسیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.ikman.lk/",
    "domain": "ikman.lk",
    "countryCode": "AS",
    "languages": [
      "en",
      "ja",
      "ko",
      "zh",
      "hi"
    ],
    "searchQuery": "site:ikman.lk (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-14-lelong-malaysia",
    "name": "Lelong Malaysia",
    "categoryNumber": 14,
    "categoryName": "آسیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.lelong.com.my/",
    "domain": "lelong.com.my",
    "countryCode": "AS",
    "languages": [
      "en",
      "ja",
      "ko",
      "zh",
      "hi"
    ],
    "searchQuery": "site:lelong.com.my (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-14-rakuten-japan",
    "name": "Rakuten Japan",
    "categoryNumber": 14,
    "categoryName": "آسیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.rakuten.co.jp/",
    "domain": "rakuten.co.jp",
    "countryCode": "AS",
    "languages": [
      "en",
      "ja",
      "ko",
      "zh",
      "hi"
    ],
    "searchQuery": "site:rakuten.co.jp (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-14-jimoty-japan",
    "name": "Jimoty Japan",
    "categoryNumber": 14,
    "categoryName": "آسیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://jmty.jp/",
    "domain": "jmty.jp",
    "countryCode": "AS",
    "languages": [
      "en",
      "ja",
      "ko",
      "zh",
      "hi"
    ],
    "searchQuery": "site:jmty.jp (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-14-mercari-japan",
    "name": "Mercari Japan",
    "categoryNumber": 14,
    "categoryName": "آسیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.mercari.com/jp/",
    "domain": "mercari.com",
    "countryCode": "AS",
    "languages": [
      "en",
      "ja",
      "ko",
      "zh",
      "hi"
    ],
    "searchQuery": "site:mercari.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-14-karrot-korea",
    "name": "Karrot Korea",
    "categoryNumber": 14,
    "categoryName": "آسیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.daangn.com/",
    "domain": "daangn.com",
    "countryCode": "AS",
    "languages": [
      "en",
      "ja",
      "ko",
      "zh",
      "hi"
    ],
    "searchQuery": "site:daangn.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-14-joonggonara-korea",
    "name": "Joonggonara Korea",
    "categoryNumber": 14,
    "categoryName": "آسیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.joongna.com/",
    "domain": "joongna.com",
    "countryCode": "AS",
    "languages": [
      "en",
      "ja",
      "ko",
      "zh",
      "hi"
    ],
    "searchQuery": "site:joongna.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-14-hello-market-korea",
    "name": "Hello Market Korea",
    "categoryNumber": 14,
    "categoryName": "آسیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.hellomarket.com/",
    "domain": "hellomarket.com",
    "countryCode": "AS",
    "languages": [
      "en",
      "ja",
      "ko",
      "zh",
      "hi"
    ],
    "searchQuery": "site:hellomarket.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-14-58-com-china",
    "name": "58.com China",
    "categoryNumber": 14,
    "categoryName": "آسیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.58.com/",
    "domain": "58.com",
    "countryCode": "AS",
    "languages": [
      "en",
      "ja",
      "ko",
      "zh",
      "hi"
    ],
    "searchQuery": "site:58.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-14-ganji-china",
    "name": "Ganji China",
    "categoryNumber": 14,
    "categoryName": "آسیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.ganji.com/",
    "domain": "ganji.com",
    "countryCode": "AS",
    "languages": [
      "en",
      "ja",
      "ko",
      "zh",
      "hi"
    ],
    "searchQuery": "site:ganji.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-14-zhaopin-china",
    "name": "Zhaopin China",
    "categoryNumber": 14,
    "categoryName": "آسیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.zhaopin.com/",
    "domain": "zhaopin.com",
    "countryCode": "AS",
    "languages": [
      "en",
      "ja",
      "ko",
      "zh",
      "hi"
    ],
    "searchQuery": "site:zhaopin.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-14-alibaba",
    "name": "Alibaba",
    "categoryNumber": 14,
    "categoryName": "آسیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.alibaba.com/",
    "domain": "alibaba.com",
    "countryCode": "AS",
    "languages": [
      "en",
      "ja",
      "ko",
      "zh",
      "hi"
    ],
    "searchQuery": "site:alibaba.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-14-made-in-china",
    "name": "Made-in-China",
    "categoryNumber": 14,
    "categoryName": "آسیا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.made-in-china.com/",
    "domain": "made-in-china.com",
    "countryCode": "AS",
    "languages": [
      "en",
      "ja",
      "ko",
      "zh",
      "hi"
    ],
    "searchQuery": "site:made-in-china.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-15-jiji-nigeria",
    "name": "Jiji Nigeria",
    "categoryNumber": 15,
    "categoryName": "آفریقا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.jiji.ng/",
    "domain": "jiji.ng",
    "countryCode": "AF",
    "languages": [
      "en",
      "fr",
      "ar"
    ],
    "searchQuery": "site:jiji.ng (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-15-jumia-nigeria",
    "name": "Jumia Nigeria",
    "categoryNumber": 15,
    "categoryName": "آفریقا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.jumia.com.ng/",
    "domain": "jumia.com.ng",
    "countryCode": "AF",
    "languages": [
      "en",
      "fr",
      "ar"
    ],
    "searchQuery": "site:jumia.com.ng (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-15-gumtree-south-africa",
    "name": "Gumtree South Africa",
    "categoryNumber": 15,
    "categoryName": "آفریقا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.gumtree.co.za/",
    "domain": "gumtree.co.za",
    "countryCode": "AF",
    "languages": [
      "en",
      "fr",
      "ar"
    ],
    "searchQuery": "site:gumtree.co.za (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-15-olx-south-africa",
    "name": "OLX South Africa",
    "categoryNumber": 15,
    "categoryName": "آفریقا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.olx.co.za/",
    "domain": "olx.co.za",
    "countryCode": "AF",
    "languages": [
      "en",
      "fr",
      "ar"
    ],
    "searchQuery": "site:olx.co.za (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-15-bob-shop",
    "name": "Bob Shop",
    "categoryNumber": 15,
    "categoryName": "آفریقا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.bobshop.co.za/",
    "domain": "bobshop.co.za",
    "countryCode": "AF",
    "languages": [
      "en",
      "fr",
      "ar"
    ],
    "searchQuery": "site:bobshop.co.za (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-15-jumia-kenya",
    "name": "Jumia Kenya",
    "categoryNumber": 15,
    "categoryName": "آفریقا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.jumia.co.ke/",
    "domain": "jumia.co.ke",
    "countryCode": "AF",
    "languages": [
      "en",
      "fr",
      "ar"
    ],
    "searchQuery": "site:jumia.co.ke (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-15-jiji-kenya",
    "name": "Jiji Kenya",
    "categoryNumber": 15,
    "categoryName": "آفریقا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.jiji.co.ke/",
    "domain": "jiji.co.ke",
    "countryCode": "AF",
    "languages": [
      "en",
      "fr",
      "ar"
    ],
    "searchQuery": "site:jiji.co.ke (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-15-jiji-uganda",
    "name": "Jiji Uganda",
    "categoryNumber": 15,
    "categoryName": "آفریقا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.jiji.ug/",
    "domain": "jiji.ug",
    "countryCode": "AF",
    "languages": [
      "en",
      "fr",
      "ar"
    ],
    "searchQuery": "site:jiji.ug (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-15-jiji-ghana",
    "name": "Jiji Ghana",
    "categoryNumber": 15,
    "categoryName": "آفریقا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.jiji.gh/",
    "domain": "jiji.gh",
    "countryCode": "AF",
    "languages": [
      "en",
      "fr",
      "ar"
    ],
    "searchQuery": "site:jiji.gh (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-15-jumia-morocco",
    "name": "Jumia Morocco",
    "categoryNumber": 15,
    "categoryName": "آفریقا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.jumia.ma/",
    "domain": "jumia.ma",
    "countryCode": "AF",
    "languages": [
      "en",
      "fr",
      "ar"
    ],
    "searchQuery": "site:jumia.ma (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-15-avito-morocco",
    "name": "Avito Morocco",
    "categoryNumber": 15,
    "categoryName": "آفریقا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.avito.ma/",
    "domain": "avito.ma",
    "countryCode": "AF",
    "languages": [
      "en",
      "fr",
      "ar"
    ],
    "searchQuery": "site:avito.ma (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-15-jumia-egypt",
    "name": "Jumia Egypt",
    "categoryNumber": 15,
    "categoryName": "آفریقا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.jumia.com.eg/",
    "domain": "jumia.com.eg",
    "countryCode": "AF",
    "languages": [
      "en",
      "fr",
      "ar"
    ],
    "searchQuery": "site:jumia.com.eg (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-15-expat-com",
    "name": "Expat.com",
    "categoryNumber": 15,
    "categoryName": "آفریقا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.expat.com/",
    "domain": "expat.com",
    "countryCode": "AF",
    "languages": [
      "en",
      "fr",
      "ar"
    ],
    "searchQuery": "site:expat.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-15-africa-business",
    "name": "Africa Business",
    "categoryNumber": 15,
    "categoryName": "آفریقا",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.africabusiness.com/",
    "domain": "africabusiness.com",
    "countryCode": "AF",
    "languages": [
      "en",
      "fr",
      "ar"
    ],
    "searchQuery": "site:africabusiness.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-16-mercado-libre-argentina",
    "name": "Mercado Libre Argentina",
    "categoryNumber": 16,
    "categoryName": "آمریکای لاتین و کارائیب",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.mercadolibre.com.ar/",
    "domain": "mercadolibre.com.ar",
    "countryCode": "LATAM",
    "languages": [
      "es",
      "pt"
    ],
    "searchQuery": "site:mercadolibre.com.ar (\"necesito pagina web\" OR \"busco desarrollador web\" OR \"busco programador\" OR \"preciso de um site\")"
  },
  {
    "id": "b-16-olx-argentina",
    "name": "OLX Argentina",
    "categoryNumber": 16,
    "categoryName": "آمریکای لاتین و کارائیب",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.olx.com.ar/",
    "domain": "olx.com.ar",
    "countryCode": "LATAM",
    "languages": [
      "es",
      "pt"
    ],
    "searchQuery": "site:olx.com.ar (\"necesito pagina web\" OR \"busco desarrollador web\" OR \"busco programador\" OR \"preciso de um site\")"
  },
  {
    "id": "b-16-mercado-libre-mexico",
    "name": "Mercado Libre Mexico",
    "categoryNumber": 16,
    "categoryName": "آمریکای لاتین و کارائیب",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.mercadolibre.com.mx/",
    "domain": "mercadolibre.com.mx",
    "countryCode": "LATAM",
    "languages": [
      "es",
      "pt"
    ],
    "searchQuery": "site:mercadolibre.com.mx (\"necesito pagina web\" OR \"busco desarrollador web\" OR \"busco programador\" OR \"preciso de um site\")"
  },
  {
    "id": "b-16-segundamano-mexico",
    "name": "Segundamano Mexico",
    "categoryNumber": 16,
    "categoryName": "آمریکای لاتین و کارائیب",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.segundamano.mx/",
    "domain": "segundamano.mx",
    "countryCode": "LATAM",
    "languages": [
      "es",
      "pt"
    ],
    "searchQuery": "site:segundamano.mx (\"necesito pagina web\" OR \"busco desarrollador web\" OR \"busco programador\" OR \"preciso de um site\")"
  },
  {
    "id": "b-16-olx-mexico",
    "name": "OLX Mexico",
    "categoryNumber": 16,
    "categoryName": "آمریکای لاتین و کارائیب",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.olx.com.mx/",
    "domain": "olx.com.mx",
    "countryCode": "LATAM",
    "languages": [
      "es",
      "pt"
    ],
    "searchQuery": "site:olx.com.mx (\"necesito pagina web\" OR \"busco desarrollador web\" OR \"busco programador\" OR \"preciso de um site\")"
  },
  {
    "id": "b-16-mercado-livre-brazil",
    "name": "Mercado Livre Brazil",
    "categoryNumber": 16,
    "categoryName": "آمریکای لاتین و کارائیب",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.mercadolivre.com.br/",
    "domain": "mercadolivre.com.br",
    "countryCode": "LATAM",
    "languages": [
      "es",
      "pt"
    ],
    "searchQuery": "site:mercadolivre.com.br (\"necesito pagina web\" OR \"busco desarrollador web\" OR \"busco programador\" OR \"preciso de um site\")"
  },
  {
    "id": "b-16-olx-brazil",
    "name": "OLX Brazil",
    "categoryNumber": 16,
    "categoryName": "آمریکای لاتین و کارائیب",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.olx.com.br/",
    "domain": "olx.com.br",
    "countryCode": "LATAM",
    "languages": [
      "es",
      "pt"
    ],
    "searchQuery": "site:olx.com.br (\"necesito pagina web\" OR \"busco desarrollador web\" OR \"busco programador\" OR \"preciso de um site\")"
  },
  {
    "id": "b-16-mercado-libre-colombia",
    "name": "Mercado Libre Colombia",
    "categoryNumber": 16,
    "categoryName": "آمریکای لاتین و کارائیب",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.mercadolibre.com.co/",
    "domain": "mercadolibre.com.co",
    "countryCode": "LATAM",
    "languages": [
      "es",
      "pt"
    ],
    "searchQuery": "site:mercadolibre.com.co (\"necesito pagina web\" OR \"busco desarrollador web\" OR \"busco programador\" OR \"preciso de um site\")"
  },
  {
    "id": "b-16-olx-colombia",
    "name": "OLX Colombia",
    "categoryNumber": 16,
    "categoryName": "آمریکای لاتین و کارائیب",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.olx.com.co/",
    "domain": "olx.com.co",
    "countryCode": "LATAM",
    "languages": [
      "es",
      "pt"
    ],
    "searchQuery": "site:olx.com.co (\"necesito pagina web\" OR \"busco desarrollador web\" OR \"busco programador\" OR \"preciso de um site\")"
  },
  {
    "id": "b-16-yapo-chile",
    "name": "Yapo Chile",
    "categoryNumber": 16,
    "categoryName": "آمریکای لاتین و کارائیب",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.yapo.cl/",
    "domain": "yapo.cl",
    "countryCode": "LATAM",
    "languages": [
      "es",
      "pt"
    ],
    "searchQuery": "site:yapo.cl (\"necesito pagina web\" OR \"busco desarrollador web\" OR \"busco programador\" OR \"preciso de um site\")"
  },
  {
    "id": "b-16-mercado-libre-chile",
    "name": "Mercado Libre Chile",
    "categoryNumber": 16,
    "categoryName": "آمریکای لاتین و کارائیب",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.mercadolibre.cl/",
    "domain": "mercadolibre.cl",
    "countryCode": "LATAM",
    "languages": [
      "es",
      "pt"
    ],
    "searchQuery": "site:mercadolibre.cl (\"necesito pagina web\" OR \"busco desarrollador web\" OR \"busco programador\" OR \"preciso de um site\")"
  },
  {
    "id": "b-16-encuentra24",
    "name": "Encuentra24",
    "categoryNumber": 16,
    "categoryName": "آمریکای لاتین و کارائیب",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.encuentra24.com/",
    "domain": "encuentra24.com",
    "countryCode": "LATAM",
    "languages": [
      "es",
      "pt"
    ],
    "searchQuery": "site:encuentra24.com (\"necesito pagina web\" OR \"busco desarrollador web\" OR \"busco programador\" OR \"preciso de um site\")"
  },
  {
    "id": "b-16-olx-peru",
    "name": "OLX Peru",
    "categoryNumber": 16,
    "categoryName": "آمریکای لاتین و کارائیب",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.olx.com.pe/",
    "domain": "olx.com.pe",
    "countryCode": "LATAM",
    "languages": [
      "es",
      "pt"
    ],
    "searchQuery": "site:olx.com.pe (\"necesito pagina web\" OR \"busco desarrollador web\" OR \"busco programador\" OR \"preciso de um site\")"
  },
  {
    "id": "b-16-mercado-libre-uruguay",
    "name": "Mercado Libre Uruguay",
    "categoryNumber": 16,
    "categoryName": "آمریکای لاتین و کارائیب",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.mercadolibre.com.uy/",
    "domain": "mercadolibre.com.uy",
    "countryCode": "LATAM",
    "languages": [
      "es",
      "pt"
    ],
    "searchQuery": "site:mercadolibre.com.uy (\"necesito pagina web\" OR \"busco desarrollador web\" OR \"busco programador\" OR \"preciso de um site\")"
  },
  {
    "id": "b-16-mercado-libre-ecuador",
    "name": "Mercado Libre Ecuador",
    "categoryNumber": 16,
    "categoryName": "آمریکای لاتین و کارائیب",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.mercadolibre.com.ec/",
    "domain": "mercadolibre.com.ec",
    "countryCode": "LATAM",
    "languages": [
      "es",
      "pt"
    ],
    "searchQuery": "site:mercadolibre.com.ec (\"necesito pagina web\" OR \"busco desarrollador web\" OR \"busco programador\" OR \"preciso de um site\")"
  },
  {
    "id": "b-16-corotos-dominican-republic",
    "name": "Corotos Dominican Republic",
    "categoryNumber": 16,
    "categoryName": "آمریکای لاتین و کارائیب",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.corotos.com.do/",
    "domain": "corotos.com.do",
    "countryCode": "LATAM",
    "languages": [
      "es",
      "pt"
    ],
    "searchQuery": "site:corotos.com.do (\"necesito pagina web\" OR \"busco desarrollador web\" OR \"busco programador\" OR \"preciso de um site\")"
  },
  {
    "id": "b-16-olx-venezuela",
    "name": "OLX Venezuela",
    "categoryNumber": 16,
    "categoryName": "آمریکای لاتین و کارائیب",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.olx.com.ve/",
    "domain": "olx.com.ve",
    "countryCode": "LATAM",
    "languages": [
      "es",
      "pt"
    ],
    "searchQuery": "site:olx.com.ve (\"necesito pagina web\" OR \"busco desarrollador web\" OR \"busco programador\" OR \"preciso de um site\")"
  },
  {
    "id": "b-16-clasificados-online-puerto-rico",
    "name": "Clasificados Online Puerto Rico",
    "categoryNumber": 16,
    "categoryName": "آمریکای لاتین و کارائیب",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.clasificadosonline.com/",
    "domain": "clasificadosonline.com",
    "countryCode": "LATAM",
    "languages": [
      "es",
      "pt"
    ],
    "searchQuery": "site:clasificadosonline.com (\"necesito pagina web\" OR \"busco desarrollador web\" OR \"busco programador\" OR \"preciso de um site\")"
  },
  {
    "id": "b-17-gumtree-australia",
    "name": "Gumtree Australia",
    "categoryNumber": 17,
    "categoryName": "استرالیا و اقیانوسیه",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.gumtree.com.au/",
    "domain": "gumtree.com.au",
    "countryCode": "AU",
    "languages": [
      "en"
    ],
    "searchQuery": "site:gumtree.com.au (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-17-gumtree-new-zealand",
    "name": "Gumtree New Zealand",
    "categoryNumber": 17,
    "categoryName": "استرالیا و اقیانوسیه",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.gumtree.co.nz/",
    "domain": "gumtree.co.nz",
    "countryCode": "AU",
    "languages": [
      "en"
    ],
    "searchQuery": "site:gumtree.co.nz (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-17-trade-me",
    "name": "Trade Me",
    "categoryNumber": 17,
    "categoryName": "استرالیا و اقیانوسیه",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.trademe.co.nz/",
    "domain": "trademe.co.nz",
    "countryCode": "AU",
    "languages": [
      "en"
    ],
    "searchQuery": "site:trademe.co.nz (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-17-locanto-australia",
    "name": "Locanto Australia",
    "categoryNumber": 17,
    "categoryName": "استرالیا و اقیانوسیه",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.locanto.com.au/",
    "domain": "locanto.com.au",
    "countryCode": "AU",
    "languages": [
      "en"
    ],
    "searchQuery": "site:locanto.com.au (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-17-locanto-new-zealand",
    "name": "Locanto New Zealand",
    "categoryNumber": 17,
    "categoryName": "استرالیا و اقیانوسیه",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.locanto.co.nz/",
    "domain": "locanto.co.nz",
    "countryCode": "AU",
    "languages": [
      "en"
    ],
    "searchQuery": "site:locanto.co.nz (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-17-adpost-australia",
    "name": "Adpost Australia",
    "categoryNumber": 17,
    "categoryName": "استرالیا و اقیانوسیه",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.adpost.com/au/",
    "domain": "adpost.com",
    "countryCode": "AU",
    "languages": [
      "en"
    ],
    "searchQuery": "site:adpost.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-17-adpost-new-zealand",
    "name": "Adpost New Zealand",
    "categoryNumber": 17,
    "categoryName": "استرالیا و اقیانوسیه",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.adpost.com/nz/",
    "domain": "adpost.com",
    "countryCode": "AU",
    "languages": [
      "en"
    ],
    "searchQuery": "site:adpost.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-18-thumbtack",
    "name": "Thumbtack",
    "categoryNumber": 18,
    "categoryName": "سایتهای آگهی درخواست خدمات و معرفی کسبوکار",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.thumbtack.com/",
    "domain": "thumbtack.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:thumbtack.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-18-bark",
    "name": "Bark",
    "categoryNumber": 18,
    "categoryName": "سایتهای آگهی درخواست خدمات و معرفی کسبوکار",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.bark.com/",
    "domain": "bark.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:bark.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-18-trustatrader",
    "name": "TrustATrader",
    "categoryNumber": 18,
    "categoryName": "سایتهای آگهی درخواست خدمات و معرفی کسبوکار",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.trustatrader.com/",
    "domain": "trustatrader.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:trustatrader.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-18-mybuilder",
    "name": "MyBuilder",
    "categoryNumber": 18,
    "categoryName": "سایتهای آگهی درخواست خدمات و معرفی کسبوکار",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.mybuilder.com/",
    "domain": "mybuilder.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:mybuilder.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-18-checkatrade",
    "name": "Checkatrade",
    "categoryNumber": 18,
    "categoryName": "سایتهای آگهی درخواست خدمات و معرفی کسبوکار",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.checkatrade.com/",
    "domain": "checkatrade.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:checkatrade.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-18-taskrabbit",
    "name": "TaskRabbit",
    "categoryNumber": 18,
    "categoryName": "سایتهای آگهی درخواست خدمات و معرفی کسبوکار",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.taskrabbit.com/",
    "domain": "taskrabbit.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:taskrabbit.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-18-angi",
    "name": "Angi",
    "categoryNumber": 18,
    "categoryName": "سایتهای آگهی درخواست خدمات و معرفی کسبوکار",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.angi.com/",
    "domain": "angi.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:angi.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-18-homeadvisor",
    "name": "HomeAdvisor",
    "categoryNumber": 18,
    "categoryName": "سایتهای آگهی درخواست خدمات و معرفی کسبوکار",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.homeadvisor.com/",
    "domain": "homeadvisor.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:homeadvisor.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-18-houzz",
    "name": "Houzz",
    "categoryNumber": 18,
    "categoryName": "سایتهای آگهی درخواست خدمات و معرفی کسبوکار",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.houzz.com/",
    "domain": "houzz.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:houzz.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-18-yelp",
    "name": "Yelp",
    "categoryNumber": 18,
    "categoryName": "سایتهای آگهی درخواست خدمات و معرفی کسبوکار",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.yelp.com/",
    "domain": "yelp.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:yelp.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-18-yellow-pages",
    "name": "Yellow Pages",
    "categoryNumber": 18,
    "categoryName": "سایتهای آگهی درخواست خدمات و معرفی کسبوکار",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.yellowpages.com/",
    "domain": "yellowpages.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:yellowpages.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-18-yell",
    "name": "Yell",
    "categoryNumber": 18,
    "categoryName": "سایتهای آگهی درخواست خدمات و معرفی کسبوکار",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.yell.com/",
    "domain": "yell.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:yell.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-18-trustpilot",
    "name": "Trustpilot",
    "categoryNumber": 18,
    "categoryName": "سایتهای آگهی درخواست خدمات و معرفی کسبوکار",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.trustpilot.com/",
    "domain": "trustpilot.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:trustpilot.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-18-alignable",
    "name": "Alignable",
    "categoryNumber": 18,
    "categoryName": "سایتهای آگهی درخواست خدمات و معرفی کسبوکار",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.alignable.com/",
    "domain": "alignable.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:alignable.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-18-manta",
    "name": "Manta",
    "categoryNumber": 18,
    "categoryName": "سایتهای آگهی درخواست خدمات و معرفی کسبوکار",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.manta.com/",
    "domain": "manta.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:manta.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-18-chamber-of-commerce",
    "name": "Chamber of Commerce",
    "categoryNumber": 18,
    "categoryName": "سایتهای آگهی درخواست خدمات و معرفی کسبوکار",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.chamberofcommerce.com/",
    "domain": "chamberofcommerce.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:chamberofcommerce.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-18-brownbook",
    "name": "Brownbook",
    "categoryNumber": 18,
    "categoryName": "سایتهای آگهی درخواست خدمات و معرفی کسبوکار",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.brownbook.net/",
    "domain": "brownbook.net",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:brownbook.net (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-18-hotfrog",
    "name": "Hotfrog",
    "categoryNumber": 18,
    "categoryName": "سایتهای آگهی درخواست خدمات و معرفی کسبوکار",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.hotfrog.com/",
    "domain": "hotfrog.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:hotfrog.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-18-cylex",
    "name": "Cylex",
    "categoryNumber": 18,
    "categoryName": "سایتهای آگهی درخواست خدمات و معرفی کسبوکار",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.cylex-international.com/",
    "domain": "cylex-international.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:cylex-international.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-18-europages",
    "name": "Europages",
    "categoryNumber": 18,
    "categoryName": "سایتهای آگهی درخواست خدمات و معرفی کسبوکار",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.europages.com/",
    "domain": "europages.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:europages.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-18-kompass",
    "name": "Kompass",
    "categoryNumber": 18,
    "categoryName": "سایتهای آگهی درخواست خدمات و معرفی کسبوکار",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.kompass.com/",
    "domain": "kompass.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:kompass.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-18-businesslist",
    "name": "BusinessList",
    "categoryNumber": 18,
    "categoryName": "سایتهای آگهی درخواست خدمات و معرفی کسبوکار",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.businesslist.com/",
    "domain": "businesslist.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:businesslist.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-18-bizcommunity",
    "name": "Bizcommunity",
    "categoryNumber": 18,
    "categoryName": "سایتهای آگهی درخواست خدمات و معرفی کسبوکار",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.bizcommunity.com/",
    "domain": "bizcommunity.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:bizcommunity.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-18-local-com",
    "name": "Local.com",
    "categoryNumber": 18,
    "categoryName": "سایتهای آگهی درخواست خدمات و معرفی کسبوکار",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.local.com/",
    "domain": "local.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:local.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-18-foursquare",
    "name": "Foursquare",
    "categoryNumber": 18,
    "categoryName": "سایتهای آگهی درخواست خدمات و معرفی کسبوکار",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.foursquare.com/",
    "domain": "foursquare.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:foursquare.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-18-showmelocal",
    "name": "ShowMeLocal",
    "categoryNumber": 18,
    "categoryName": "سایتهای آگهی درخواست خدمات و معرفی کسبوکار",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.showmelocal.com/",
    "domain": "showmelocal.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:showmelocal.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-18-cybo",
    "name": "Cybo",
    "categoryNumber": 18,
    "categoryName": "سایتهای آگهی درخواست خدمات و معرفی کسبوکار",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.cybo.com/",
    "domain": "cybo.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:cybo.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-18-opendi",
    "name": "Opendi",
    "categoryNumber": 18,
    "categoryName": "سایتهای آگهی درخواست خدمات و معرفی کسبوکار",
    "categoryType": "CLASSIFIED",
    "canonicalUrl": "https://www.opendi.com/",
    "domain": "opendi.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:opendi.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-19-sam-gov",
    "name": "SAM.gov",
    "categoryNumber": 19,
    "categoryName": "سایتهای مناقصه و درخواست پیشنهاد پروژه (RFP)",
    "categoryType": "PROCUREMENT",
    "canonicalUrl": "https://sam.gov/",
    "domain": "sam.gov",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:sam.gov (\"website design\" OR \"web portal\" OR \"software development\" OR \"RFP\" OR \"tender\")"
  },
  {
    "id": "b-19-ted-europe",
    "name": "TED Europe",
    "categoryNumber": 19,
    "categoryName": "سایتهای مناقصه و درخواست پیشنهاد پروژه (RFP)",
    "categoryType": "PROCUREMENT",
    "canonicalUrl": "https://ted.europa.eu/",
    "domain": "ted.europa.eu",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:ted.europa.eu (\"website design\" OR \"web portal\" OR \"software development\" OR \"RFP\" OR \"tender\")"
  },
  {
    "id": "b-19-find-a-tender-uk",
    "name": "Find a Tender UK",
    "categoryNumber": 19,
    "categoryName": "سایتهای مناقصه و درخواست پیشنهاد پروژه (RFP)",
    "categoryType": "PROCUREMENT",
    "canonicalUrl": "https://www.find-tender.service.gov.uk/",
    "domain": "find-tender.service.gov.uk",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:find-tender.service.gov.uk (\"website design\" OR \"web portal\" OR \"software development\" OR \"RFP\" OR \"tender\")"
  },
  {
    "id": "b-19-contracts-finder-uk",
    "name": "Contracts Finder UK",
    "categoryNumber": 19,
    "categoryName": "سایتهای مناقصه و درخواست پیشنهاد پروژه (RFP)",
    "categoryType": "PROCUREMENT",
    "canonicalUrl": "https://www.contractsfinder.service.gov.uk/",
    "domain": "contractsfinder.service.gov.uk",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:contractsfinder.service.gov.uk (\"website design\" OR \"web portal\" OR \"software development\" OR \"RFP\" OR \"tender\")"
  },
  {
    "id": "b-19-canadabuys",
    "name": "CanadaBuys",
    "categoryNumber": 19,
    "categoryName": "سایتهای مناقصه و درخواست پیشنهاد پروژه (RFP)",
    "categoryType": "PROCUREMENT",
    "canonicalUrl": "https://canadabuys.canada.ca/",
    "domain": "canadabuys.canada.ca",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:canadabuys.canada.ca (\"website design\" OR \"web portal\" OR \"software development\" OR \"RFP\" OR \"tender\")"
  },
  {
    "id": "b-19-austender",
    "name": "AusTender",
    "categoryNumber": 19,
    "categoryName": "سایتهای مناقصه و درخواست پیشنهاد پروژه (RFP)",
    "categoryType": "PROCUREMENT",
    "canonicalUrl": "https://www.tenders.gov.au/",
    "domain": "tenders.gov.au",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:tenders.gov.au (\"website design\" OR \"web portal\" OR \"software development\" OR \"RFP\" OR \"tender\")"
  },
  {
    "id": "b-19-gets-new-zealand",
    "name": "GETS New Zealand",
    "categoryNumber": 19,
    "categoryName": "سایتهای مناقصه و درخواست پیشنهاد پروژه (RFP)",
    "categoryType": "PROCUREMENT",
    "canonicalUrl": "https://www.gets.govt.nz/",
    "domain": "gets.govt.nz",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:gets.govt.nz (\"website design\" OR \"web portal\" OR \"software development\" OR \"RFP\" OR \"tender\")"
  },
  {
    "id": "b-19-un-global-marketplace",
    "name": "UN Global Marketplace",
    "categoryNumber": 19,
    "categoryName": "سایتهای مناقصه و درخواست پیشنهاد پروژه (RFP)",
    "categoryType": "PROCUREMENT",
    "canonicalUrl": "https://www.ungm.org/",
    "domain": "ungm.org",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:ungm.org (\"website design\" OR \"web portal\" OR \"software development\" OR \"RFP\" OR \"tender\")"
  },
  {
    "id": "b-19-world-bank-procurement",
    "name": "World Bank Procurement",
    "categoryNumber": 19,
    "categoryName": "سایتهای مناقصه و درخواست پیشنهاد پروژه (RFP)",
    "categoryType": "PROCUREMENT",
    "canonicalUrl": "https://www.worldbank.org/en/projects-operations/products-and-services/procurement-projects-programs",
    "domain": "worldbank.org",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:worldbank.org (\"website design\" OR \"web portal\" OR \"software development\" OR \"RFP\" OR \"tender\")"
  },
  {
    "id": "b-19-asian-development-bank-procurement",
    "name": "Asian Development Bank Procurement",
    "categoryNumber": 19,
    "categoryName": "سایتهای مناقصه و درخواست پیشنهاد پروژه (RFP)",
    "categoryType": "PROCUREMENT",
    "canonicalUrl": "https://www.adb.org/business/main",
    "domain": "adb.org",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:adb.org (\"website design\" OR \"web portal\" OR \"software development\" OR \"RFP\" OR \"tender\")"
  },
  {
    "id": "b-19-ebrd-procurement",
    "name": "EBRD Procurement",
    "categoryNumber": 19,
    "categoryName": "سایتهای مناقصه و درخواست پیشنهاد پروژه (RFP)",
    "categoryType": "PROCUREMENT",
    "canonicalUrl": "https://www.ebrd.com/work-with-us/procurement.html",
    "domain": "ebrd.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:ebrd.com (\"website design\" OR \"web portal\" OR \"software development\" OR \"RFP\" OR \"tender\")"
  },
  {
    "id": "b-19-african-development-bank",
    "name": "African Development Bank",
    "categoryNumber": 19,
    "categoryName": "سایتهای مناقصه و درخواست پیشنهاد پروژه (RFP)",
    "categoryType": "PROCUREMENT",
    "canonicalUrl": "https://www.afdb.org/en/projects-and-operations/procurement",
    "domain": "afdb.org",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:afdb.org (\"website design\" OR \"web portal\" OR \"software development\" OR \"RFP\" OR \"tender\")"
  },
  {
    "id": "b-19-inter-american-development-bank",
    "name": "Inter-American Development Bank",
    "categoryNumber": 19,
    "categoryName": "سایتهای مناقصه و درخواست پیشنهاد پروژه (RFP)",
    "categoryType": "PROCUREMENT",
    "canonicalUrl": "https://www.iadb.org/en/how-we-can-work-together/procurement",
    "domain": "iadb.org",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:iadb.org (\"website design\" OR \"web portal\" OR \"software development\" OR \"RFP\" OR \"tender\")"
  },
  {
    "id": "b-19-development-business",
    "name": "Development Business",
    "categoryNumber": 19,
    "categoryName": "سایتهای مناقصه و درخواست پیشنهاد پروژه (RFP)",
    "categoryType": "PROCUREMENT",
    "canonicalUrl": "https://www.devbusiness.com/",
    "domain": "devbusiness.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:devbusiness.com (\"website design\" OR \"web portal\" OR \"software development\" OR \"RFP\" OR \"tender\")"
  },
  {
    "id": "b-19-dgmarket",
    "name": "DGMarket",
    "categoryNumber": 19,
    "categoryName": "سایتهای مناقصه و درخواست پیشنهاد پروژه (RFP)",
    "categoryType": "PROCUREMENT",
    "canonicalUrl": "https://www.dgmarket.com/",
    "domain": "dgmarket.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:dgmarket.com (\"website design\" OR \"web portal\" OR \"software development\" OR \"RFP\" OR \"tender\")"
  },
  {
    "id": "b-19-tendersinfo",
    "name": "TendersInfo",
    "categoryNumber": 19,
    "categoryName": "سایتهای مناقصه و درخواست پیشنهاد پروژه (RFP)",
    "categoryType": "PROCUREMENT",
    "canonicalUrl": "https://www.tendersinfo.com/",
    "domain": "tendersinfo.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:tendersinfo.com (\"website design\" OR \"web portal\" OR \"software development\" OR \"RFP\" OR \"tender\")"
  },
  {
    "id": "b-19-tenderdetail",
    "name": "TenderDetail",
    "categoryNumber": 19,
    "categoryName": "سایتهای مناقصه و درخواست پیشنهاد پروژه (RFP)",
    "categoryType": "PROCUREMENT",
    "canonicalUrl": "https://www.tenderdetail.com/",
    "domain": "tenderdetail.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:tenderdetail.com (\"website design\" OR \"web portal\" OR \"software development\" OR \"RFP\" OR \"tender\")"
  },
  {
    "id": "b-19-global-tenders",
    "name": "Global Tenders",
    "categoryNumber": 19,
    "categoryName": "سایتهای مناقصه و درخواست پیشنهاد پروژه (RFP)",
    "categoryType": "PROCUREMENT",
    "canonicalUrl": "https://www.globaltenders.com/",
    "domain": "globaltenders.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:globaltenders.com (\"website design\" OR \"web portal\" OR \"software development\" OR \"RFP\" OR \"tender\")"
  },
  {
    "id": "b-19-tendersontime",
    "name": "TendersOnTime",
    "categoryNumber": 19,
    "categoryName": "سایتهای مناقصه و درخواست پیشنهاد پروژه (RFP)",
    "categoryType": "PROCUREMENT",
    "canonicalUrl": "https://www.tendersontime.com/",
    "domain": "tendersontime.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:tendersontime.com (\"website design\" OR \"web portal\" OR \"software development\" OR \"RFP\" OR \"tender\")"
  },
  {
    "id": "b-19-biddingsource",
    "name": "BiddingSource",
    "categoryNumber": 19,
    "categoryName": "سایتهای مناقصه و درخواست پیشنهاد پروژه (RFP)",
    "categoryType": "PROCUREMENT",
    "canonicalUrl": "https://www.biddingsource.com/",
    "domain": "biddingsource.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:biddingsource.com (\"website design\" OR \"web portal\" OR \"software development\" OR \"RFP\" OR \"tender\")"
  },
  {
    "id": "b-19-openopps-procurement-sources",
    "name": "OpenOpps Procurement Sources",
    "categoryNumber": 19,
    "categoryName": "سایتهای مناقصه و درخواست پیشنهاد پروژه (RFP)",
    "categoryType": "PROCUREMENT",
    "canonicalUrl": "https://www.openopps.com/sources/",
    "domain": "openopps.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:openopps.com (\"website design\" OR \"web portal\" OR \"software development\" OR \"RFP\" OR \"tender\")"
  },
  {
    "id": "b-19-scouttide",
    "name": "ScoutTide",
    "categoryNumber": 19,
    "categoryName": "سایتهای مناقصه و درخواست پیشنهاد پروژه (RFP)",
    "categoryType": "PROCUREMENT",
    "canonicalUrl": "https://www.scouttide.com/",
    "domain": "scouttide.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:scouttide.com (\"website design\" OR \"web portal\" OR \"software development\" OR \"RFP\" OR \"tender\")"
  },
  {
    "id": "b-19-gebiz-singapore",
    "name": "GeBIZ Singapore",
    "categoryNumber": 19,
    "categoryName": "سایتهای مناقصه و درخواست پیشنهاد پروژه (RFP)",
    "categoryType": "PROCUREMENT",
    "canonicalUrl": "https://www.gebiz.gov.sg/",
    "domain": "gebiz.gov.sg",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:gebiz.gov.sg (\"website design\" OR \"web portal\" OR \"software development\" OR \"RFP\" OR \"tender\")"
  },
  {
    "id": "b-19-ungm-notices",
    "name": "UNGM Notices",
    "categoryNumber": 19,
    "categoryName": "سایتهای مناقصه و درخواست پیشنهاد پروژه (RFP)",
    "categoryType": "PROCUREMENT",
    "canonicalUrl": "https://www.ungm.org/Public/Notice",
    "domain": "ungm.org",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fr"
    ],
    "searchQuery": "site:ungm.org (\"website design\" OR \"web portal\" OR \"software development\" OR \"RFP\" OR \"tender\")"
  },
  {
    "id": "b-20-f6s",
    "name": "F6S",
    "categoryNumber": 20,
    "categoryName": "سایتهای اختصاصی درخواست طراحی، توسعه و همکاری استارتاپی",
    "categoryType": "STARTUP",
    "canonicalUrl": "https://www.f6s.com/",
    "domain": "f6s.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:f6s.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-20-y-combinator",
    "name": "Y Combinator",
    "categoryNumber": 20,
    "categoryName": "سایتهای اختصاصی درخواست طراحی، توسعه و همکاری استارتاپی",
    "categoryType": "STARTUP",
    "canonicalUrl": "https://www.ycombinator.com/",
    "domain": "ycombinator.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:ycombinator.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-20-indie-hackers",
    "name": "Indie Hackers",
    "categoryNumber": 20,
    "categoryName": "سایتهای اختصاصی درخواست طراحی، توسعه و همکاری استارتاپی",
    "categoryType": "STARTUP",
    "canonicalUrl": "https://www.indiehackers.com/",
    "domain": "indiehackers.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:indiehackers.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-20-product-hunt",
    "name": "Product Hunt",
    "categoryNumber": 20,
    "categoryName": "سایتهای اختصاصی درخواست طراحی، توسعه و همکاری استارتاپی",
    "categoryType": "STARTUP",
    "canonicalUrl": "https://www.producthunt.com/",
    "domain": "producthunt.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:producthunt.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-20-startups-com",
    "name": "Startups.com",
    "categoryNumber": 20,
    "categoryName": "سایتهای اختصاصی درخواست طراحی، توسعه و همکاری استارتاپی",
    "categoryType": "STARTUP",
    "canonicalUrl": "https://www.startups.com/",
    "domain": "startups.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:startups.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-20-cofounderslab",
    "name": "CoFoundersLab",
    "categoryNumber": 20,
    "categoryName": "سایتهای اختصاصی درخواست طراحی، توسعه و همکاری استارتاپی",
    "categoryType": "STARTUP",
    "canonicalUrl": "https://www.cofounderslab.com/",
    "domain": "cofounderslab.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:cofounderslab.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-20-founder2be",
    "name": "Founder2be",
    "categoryNumber": 20,
    "categoryName": "سایتهای اختصاصی درخواست طراحی، توسعه و همکاری استارتاپی",
    "categoryType": "STARTUP",
    "canonicalUrl": "https://www.founder2be.com/",
    "domain": "founder2be.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:founder2be.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-20-startup-school",
    "name": "Startup School",
    "categoryNumber": 20,
    "categoryName": "سایتهای اختصاصی درخواست طراحی، توسعه و همکاری استارتاپی",
    "categoryType": "STARTUP",
    "canonicalUrl": "https://www.startupschool.org/",
    "domain": "startupschool.org",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:startupschool.org (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-20-wip",
    "name": "WIP",
    "categoryNumber": 20,
    "categoryName": "سایتهای اختصاصی درخواست طراحی، توسعه و همکاری استارتاپی",
    "categoryType": "STARTUP",
    "canonicalUrl": "https://www.wip.co/",
    "domain": "wip.co",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:wip.co (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-20-makerlog",
    "name": "Makerlog",
    "categoryNumber": 20,
    "categoryName": "سایتهای اختصاصی درخواست طراحی، توسعه و همکاری استارتاپی",
    "categoryType": "STARTUP",
    "canonicalUrl": "https://www.makerlog.com/",
    "domain": "makerlog.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:makerlog.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-20-sideprojectors",
    "name": "SideProjectors",
    "categoryNumber": 20,
    "categoryName": "سایتهای اختصاصی درخواست طراحی، توسعه و همکاری استارتاپی",
    "categoryType": "STARTUP",
    "canonicalUrl": "https://www.sideprojectors.com/",
    "domain": "sideprojectors.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:sideprojectors.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-20-microns",
    "name": "Microns",
    "categoryNumber": 20,
    "categoryName": "سایتهای اختصاصی درخواست طراحی، توسعه و همکاری استارتاپی",
    "categoryType": "STARTUP",
    "canonicalUrl": "https://www.microns.io/",
    "domain": "microns.io",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:microns.io (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-20-acquire-com",
    "name": "Acquire.com",
    "categoryNumber": 20,
    "categoryName": "سایتهای اختصاصی درخواست طراحی، توسعه و همکاری استارتاپی",
    "categoryType": "STARTUP",
    "canonicalUrl": "https://www.acquire.com/",
    "domain": "acquire.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:acquire.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-20-flippa",
    "name": "Flippa",
    "categoryNumber": 20,
    "categoryName": "سایتهای اختصاصی درخواست طراحی، توسعه و همکاری استارتاپی",
    "categoryType": "STARTUP",
    "canonicalUrl": "https://flippa.com/",
    "domain": "flippa.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:flippa.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-20-bizbuysell",
    "name": "BizBuySell",
    "categoryNumber": 20,
    "categoryName": "سایتهای اختصاصی درخواست طراحی، توسعه و همکاری استارتاپی",
    "categoryType": "STARTUP",
    "canonicalUrl": "https://www.bizbuysell.com/",
    "domain": "bizbuysell.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:bizbuysell.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-20-empire-flippers",
    "name": "Empire Flippers",
    "categoryNumber": 20,
    "categoryName": "سایتهای اختصاصی درخواست طراحی، توسعه و همکاری استارتاپی",
    "categoryType": "STARTUP",
    "canonicalUrl": "https://www.empireflippers.com/",
    "domain": "empireflippers.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:empireflippers.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-20-indie-hackers-2",
    "name": "Indie Hackers",
    "categoryNumber": 20,
    "categoryName": "سایتهای اختصاصی درخواست طراحی، توسعه و همکاری استارتاپی",
    "categoryType": "STARTUP",
    "canonicalUrl": "https://www.indiehackers.com/",
    "domain": "indiehackers.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:indiehackers.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-20-launching-next",
    "name": "Launching Next",
    "categoryNumber": 20,
    "categoryName": "سایتهای اختصاصی درخواست طراحی، توسعه و همکاری استارتاپی",
    "categoryType": "STARTUP",
    "canonicalUrl": "https://www.launchingnext.com/",
    "domain": "launchingnext.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:launchingnext.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-20-betalist",
    "name": "BetaList",
    "categoryNumber": 20,
    "categoryName": "سایتهای اختصاصی درخواست طراحی، توسعه و همکاری استارتاپی",
    "categoryType": "STARTUP",
    "canonicalUrl": "https://betalist.com/",
    "domain": "betalist.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:betalist.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-20-betalist-2",
    "name": "BetaList",
    "categoryNumber": 20,
    "categoryName": "سایتهای اختصاصی درخواست طراحی، توسعه و همکاری استارتاپی",
    "categoryType": "STARTUP",
    "canonicalUrl": "https://www.betalist.com/",
    "domain": "betalist.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:betalist.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-20-uneed",
    "name": "Uneed",
    "categoryNumber": 20,
    "categoryName": "سایتهای اختصاصی درخواست طراحی، توسعه و همکاری استارتاپی",
    "categoryType": "STARTUP",
    "canonicalUrl": "https://www.uneed.best/",
    "domain": "uneed.best",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:uneed.best (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-20-peerlist",
    "name": "Peerlist",
    "categoryNumber": 20,
    "categoryName": "سایتهای اختصاصی درخواست طراحی، توسعه و همکاری استارتاپی",
    "categoryType": "STARTUP",
    "canonicalUrl": "https://www.peerlist.io/",
    "domain": "peerlist.io",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:peerlist.io (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-20-work-at-a-startup",
    "name": "Work at a Startup",
    "categoryNumber": 20,
    "categoryName": "سایتهای اختصاصی درخواست طراحی، توسعه و همکاری استارتاپی",
    "categoryType": "STARTUP",
    "canonicalUrl": "https://www.workatastartup.com/",
    "domain": "workatastartup.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:workatastartup.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-21-google-search",
    "name": "Google Search",
    "categoryNumber": 21,
    "categoryName": "موتورهای جستوجوی آگهی و جمعآوری فرصتها",
    "categoryType": "SEARCH_ENGINE",
    "canonicalUrl": "https://www.google.com/",
    "domain": "google.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa"
    ],
    "searchQuery": "site:google.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-21-bing",
    "name": "Bing",
    "categoryNumber": 21,
    "categoryName": "موتورهای جستوجوی آگهی و جمعآوری فرصتها",
    "categoryType": "SEARCH_ENGINE",
    "canonicalUrl": "https://www.bing.com/",
    "domain": "bing.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa"
    ],
    "searchQuery": "site:bing.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-21-brave-search",
    "name": "Brave Search",
    "categoryNumber": 21,
    "categoryName": "موتورهای جستوجوی آگهی و جمعآوری فرصتها",
    "categoryType": "SEARCH_ENGINE",
    "canonicalUrl": "https://search.brave.com/",
    "domain": "search.brave.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa"
    ],
    "searchQuery": "site:search.brave.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-21-duckduckgo",
    "name": "DuckDuckGo",
    "categoryNumber": 21,
    "categoryName": "موتورهای جستوجوی آگهی و جمعآوری فرصتها",
    "categoryType": "SEARCH_ENGINE",
    "canonicalUrl": "https://duckduckgo.com/",
    "domain": "duckduckgo.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa"
    ],
    "searchQuery": "site:duckduckgo.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-21-startpage",
    "name": "Startpage",
    "categoryNumber": 21,
    "categoryName": "موتورهای جستوجوی آگهی و جمعآوری فرصتها",
    "categoryType": "SEARCH_ENGINE",
    "canonicalUrl": "https://www.startpage.com/",
    "domain": "startpage.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa"
    ],
    "searchQuery": "site:startpage.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-21-mojeek",
    "name": "Mojeek",
    "categoryNumber": 21,
    "categoryName": "موتورهای جستوجوی آگهی و جمعآوری فرصتها",
    "categoryType": "SEARCH_ENGINE",
    "canonicalUrl": "https://www.mojeek.com/",
    "domain": "mojeek.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa"
    ],
    "searchQuery": "site:mojeek.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-21-exalead",
    "name": "Exalead",
    "categoryNumber": 21,
    "categoryName": "موتورهای جستوجوی آگهی و جمعآوری فرصتها",
    "categoryType": "SEARCH_ENGINE",
    "canonicalUrl": "https://www.exalead.com/",
    "domain": "exalead.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa"
    ],
    "searchQuery": "site:exalead.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-21-talkwalker",
    "name": "Talkwalker",
    "categoryNumber": 21,
    "categoryName": "موتورهای جستوجوی آگهی و جمعآوری فرصتها",
    "categoryType": "SEARCH_ENGINE",
    "canonicalUrl": "https://www.talkwalker.com/",
    "domain": "talkwalker.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa"
    ],
    "searchQuery": "site:talkwalker.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-21-brand24",
    "name": "Brand24",
    "categoryNumber": 21,
    "categoryName": "موتورهای جستوجوی آگهی و جمعآوری فرصتها",
    "categoryType": "SEARCH_ENGINE",
    "canonicalUrl": "https://brand24.com/",
    "domain": "brand24.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa"
    ],
    "searchQuery": "site:brand24.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-21-mention",
    "name": "Mention",
    "categoryNumber": 21,
    "categoryName": "موتورهای جستوجوی آگهی و جمعآوری فرصتها",
    "categoryType": "SEARCH_ENGINE",
    "canonicalUrl": "https://mention.com/",
    "domain": "mention.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa"
    ],
    "searchQuery": "site:mention.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-21-meltwater",
    "name": "Meltwater",
    "categoryNumber": 21,
    "categoryName": "موتورهای جستوجوی آگهی و جمعآوری فرصتها",
    "categoryType": "SEARCH_ENGINE",
    "canonicalUrl": "https://www.meltwater.com/",
    "domain": "meltwater.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa"
    ],
    "searchQuery": "site:meltwater.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-21-awario",
    "name": "Awario",
    "categoryNumber": 21,
    "categoryName": "موتورهای جستوجوی آگهی و جمعآوری فرصتها",
    "categoryType": "SEARCH_ENGINE",
    "canonicalUrl": "https://awario.com/",
    "domain": "awario.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa"
    ],
    "searchQuery": "site:awario.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-21-brandwatch",
    "name": "Brandwatch",
    "categoryNumber": 21,
    "categoryName": "موتورهای جستوجوی آگهی و جمعآوری فرصتها",
    "categoryType": "SEARCH_ENGINE",
    "canonicalUrl": "https://www.brandwatch.com/",
    "domain": "brandwatch.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa"
    ],
    "searchQuery": "site:brandwatch.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-21-f5bot",
    "name": "F5Bot",
    "categoryNumber": 21,
    "categoryName": "موتورهای جستوجوی آگهی و جمعآوری فرصتها",
    "categoryType": "SEARCH_ENGINE",
    "canonicalUrl": "https://www.f5bot.com/",
    "domain": "f5bot.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa"
    ],
    "searchQuery": "site:f5bot.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-21-syften",
    "name": "Syften",
    "categoryNumber": 21,
    "categoryName": "موتورهای جستوجوی آگهی و جمعآوری فرصتها",
    "categoryType": "SEARCH_ENGINE",
    "canonicalUrl": "https://syften.com/",
    "domain": "syften.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa"
    ],
    "searchQuery": "site:syften.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-21-visualping",
    "name": "Visualping",
    "categoryNumber": 21,
    "categoryName": "موتورهای جستوجوی آگهی و جمعآوری فرصتها",
    "categoryType": "SEARCH_ENGINE",
    "canonicalUrl": "https://visualping.io/",
    "domain": "visualping.io",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa"
    ],
    "searchQuery": "site:visualping.io (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-21-distill",
    "name": "Distill",
    "categoryNumber": 21,
    "categoryName": "موتورهای جستوجوی آگهی و جمعآوری فرصتها",
    "categoryType": "SEARCH_ENGINE",
    "canonicalUrl": "https://distill.io/",
    "domain": "distill.io",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa"
    ],
    "searchQuery": "site:distill.io (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-21-changedetection-io",
    "name": "ChangeDetection.io",
    "categoryNumber": 21,
    "categoryName": "موتورهای جستوجوی آگهی و جمعآوری فرصتها",
    "categoryType": "SEARCH_ENGINE",
    "canonicalUrl": "https://changedetection.io/",
    "domain": "changedetection.io",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa"
    ],
    "searchQuery": "site:changedetection.io (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-21-google-alerts",
    "name": "Google Alerts",
    "categoryNumber": 21,
    "categoryName": "موتورهای جستوجوی آگهی و جمعآوری فرصتها",
    "categoryType": "SEARCH_ENGINE",
    "canonicalUrl": "https://www.google.com/alerts",
    "domain": "google.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa"
    ],
    "searchQuery": "site:google.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-21-requestsignals",
    "name": "RequestSignals",
    "categoryNumber": 21,
    "categoryName": "موتورهای جستوجوی آگهی و جمعآوری فرصتها",
    "categoryType": "SEARCH_ENGINE",
    "canonicalUrl": "https://requestsignals.com/",
    "domain": "requestsignals.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa"
    ],
    "searchQuery": "site:requestsignals.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-21-hearbuyers",
    "name": "HearBuyers",
    "categoryNumber": 21,
    "categoryName": "موتورهای جستوجوی آگهی و جمعآوری فرصتها",
    "categoryType": "SEARCH_ENGINE",
    "canonicalUrl": "https://hearbuyers.com/",
    "domain": "hearbuyers.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa"
    ],
    "searchQuery": "site:hearbuyers.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-21-larvabot",
    "name": "Larvabot",
    "categoryNumber": 21,
    "categoryName": "موتورهای جستوجوی آگهی و جمعآوری فرصتها",
    "categoryType": "SEARCH_ENGINE",
    "canonicalUrl": "https://larvabot.com/",
    "domain": "larvabot.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa"
    ],
    "searchQuery": "site:larvabot.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-21-anymd-social-search",
    "name": "AnyMD Social Search",
    "categoryNumber": 21,
    "categoryName": "موتورهای جستوجوی آگهی و جمعآوری فرصتها",
    "categoryType": "SEARCH_ENGINE",
    "canonicalUrl": "https://anymd.cc/docs/social-search",
    "domain": "anymd.cc",
    "countryCode": "GLOBAL",
    "languages": [
      "en",
      "fa"
    ],
    "searchQuery": "site:anymd.cc (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-22-google-maps",
    "name": "Google Maps",
    "categoryNumber": 22,
    "categoryName": "دایرکتوریهای تجاری و بانک اطلاعات کسبوکارها",
    "categoryType": "DIRECTORY",
    "canonicalUrl": "https://www.google.com/maps/",
    "domain": "google.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:google.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-22-yelp",
    "name": "Yelp",
    "categoryNumber": 22,
    "categoryName": "دایرکتوریهای تجاری و بانک اطلاعات کسبوکارها",
    "categoryType": "DIRECTORY",
    "canonicalUrl": "https://www.yelp.com/",
    "domain": "yelp.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:yelp.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-22-bing-maps",
    "name": "Bing Maps",
    "categoryNumber": 22,
    "categoryName": "دایرکتوریهای تجاری و بانک اطلاعات کسبوکارها",
    "categoryType": "DIRECTORY",
    "canonicalUrl": "https://www.bing.com/maps",
    "domain": "bing.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:bing.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-22-yellow-pages",
    "name": "Yellow Pages",
    "categoryNumber": 22,
    "categoryName": "دایرکتوریهای تجاری و بانک اطلاعات کسبوکارها",
    "categoryType": "DIRECTORY",
    "canonicalUrl": "https://www.yellowpages.com/",
    "domain": "yellowpages.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:yellowpages.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-22-yell",
    "name": "Yell",
    "categoryNumber": 22,
    "categoryName": "دایرکتوریهای تجاری و بانک اطلاعات کسبوکارها",
    "categoryType": "DIRECTORY",
    "canonicalUrl": "https://www.yell.com/",
    "domain": "yell.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:yell.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-22-manta",
    "name": "Manta",
    "categoryNumber": 22,
    "categoryName": "دایرکتوریهای تجاری و بانک اطلاعات کسبوکارها",
    "categoryType": "DIRECTORY",
    "canonicalUrl": "https://www.manta.com/",
    "domain": "manta.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:manta.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-22-crunchbase",
    "name": "Crunchbase",
    "categoryNumber": 22,
    "categoryName": "دایرکتوریهای تجاری و بانک اطلاعات کسبوکارها",
    "categoryType": "DIRECTORY",
    "canonicalUrl": "https://www.crunchbase.com/",
    "domain": "crunchbase.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:crunchbase.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-22-apollo",
    "name": "Apollo",
    "categoryNumber": 22,
    "categoryName": "دایرکتوریهای تجاری و بانک اطلاعات کسبوکارها",
    "categoryType": "DIRECTORY",
    "canonicalUrl": "https://www.apollo.io/",
    "domain": "apollo.io",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:apollo.io (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-22-zoominfo",
    "name": "ZoomInfo",
    "categoryNumber": 22,
    "categoryName": "دایرکتوریهای تجاری و بانک اطلاعات کسبوکارها",
    "categoryType": "DIRECTORY",
    "canonicalUrl": "https://www.zoominfo.com/",
    "domain": "zoominfo.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:zoominfo.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-22-lusha",
    "name": "Lusha",
    "categoryNumber": 22,
    "categoryName": "دایرکتوریهای تجاری و بانک اطلاعات کسبوکارها",
    "categoryType": "DIRECTORY",
    "canonicalUrl": "https://www.lusha.com/",
    "domain": "lusha.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:lusha.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-22-dun-bradstreet",
    "name": "Dun & Bradstreet",
    "categoryNumber": 22,
    "categoryName": "دایرکتوریهای تجاری و بانک اطلاعات کسبوکارها",
    "categoryType": "DIRECTORY",
    "canonicalUrl": "https://www.dnb.com/",
    "domain": "dnb.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:dnb.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-22-cognism",
    "name": "Cognism",
    "categoryNumber": 22,
    "categoryName": "دایرکتوریهای تجاری و بانک اطلاعات کسبوکارها",
    "categoryType": "DIRECTORY",
    "canonicalUrl": "https://www.cognism.com/",
    "domain": "cognism.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:cognism.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-22-clutch",
    "name": "Clutch",
    "categoryNumber": 22,
    "categoryName": "دایرکتوریهای تجاری و بانک اطلاعات کسبوکارها",
    "categoryType": "DIRECTORY",
    "canonicalUrl": "https://www.clutch.co/",
    "domain": "clutch.co",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:clutch.co (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-22-designrush",
    "name": "DesignRush",
    "categoryNumber": 22,
    "categoryName": "دایرکتوریهای تجاری و بانک اطلاعات کسبوکارها",
    "categoryType": "DIRECTORY",
    "canonicalUrl": "https://www.designrush.com/",
    "domain": "designrush.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:designrush.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-22-goodfirms",
    "name": "GoodFirms",
    "categoryNumber": 22,
    "categoryName": "دایرکتوریهای تجاری و بانک اطلاعات کسبوکارها",
    "categoryType": "DIRECTORY",
    "canonicalUrl": "https://www.goodfirms.co/",
    "domain": "goodfirms.co",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:goodfirms.co (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-22-sortlist",
    "name": "Sortlist",
    "categoryNumber": 22,
    "categoryName": "دایرکتوریهای تجاری و بانک اطلاعات کسبوکارها",
    "categoryType": "DIRECTORY",
    "canonicalUrl": "https://www.sortlist.com/",
    "domain": "sortlist.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:sortlist.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-22-the-manifest",
    "name": "The Manifest",
    "categoryNumber": 22,
    "categoryName": "دایرکتوریهای تجاری و بانک اطلاعات کسبوکارها",
    "categoryType": "DIRECTORY",
    "canonicalUrl": "https://www.themanifest.com/",
    "domain": "themanifest.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:themanifest.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-22-agency-spotter",
    "name": "Agency Spotter",
    "categoryNumber": 22,
    "categoryName": "دایرکتوریهای تجاری و بانک اطلاعات کسبوکارها",
    "categoryType": "DIRECTORY",
    "canonicalUrl": "https://www.agencyspotter.com/",
    "domain": "agencyspotter.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:agencyspotter.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-22-bark",
    "name": "Bark",
    "categoryNumber": 22,
    "categoryName": "دایرکتوریهای تجاری و بانک اطلاعات کسبوکارها",
    "categoryType": "DIRECTORY",
    "canonicalUrl": "https://www.bark.com/",
    "domain": "bark.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:bark.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-22-chamber-of-commerce",
    "name": "Chamber of Commerce",
    "categoryNumber": 22,
    "categoryName": "دایرکتوریهای تجاری و بانک اطلاعات کسبوکارها",
    "categoryType": "DIRECTORY",
    "canonicalUrl": "https://www.chamberofcommerce.com/",
    "domain": "chamberofcommerce.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:chamberofcommerce.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-22-europages",
    "name": "Europages",
    "categoryNumber": 22,
    "categoryName": "دایرکتوریهای تجاری و بانک اطلاعات کسبوکارها",
    "categoryType": "DIRECTORY",
    "canonicalUrl": "https://www.europages.com/",
    "domain": "europages.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:europages.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-22-kompass",
    "name": "Kompass",
    "categoryNumber": 22,
    "categoryName": "دایرکتوریهای تجاری و بانک اطلاعات کسبوکارها",
    "categoryType": "DIRECTORY",
    "canonicalUrl": "https://www.kompass.com/",
    "domain": "kompass.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:kompass.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-22-opencorporates",
    "name": "OpenCorporates",
    "categoryNumber": 22,
    "categoryName": "دایرکتوریهای تجاری و بانک اطلاعات کسبوکارها",
    "categoryType": "DIRECTORY",
    "canonicalUrl": "https://www.opencorporates.com/",
    "domain": "opencorporates.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:opencorporates.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-22-bizapedia",
    "name": "Bizapedia",
    "categoryNumber": 22,
    "categoryName": "دایرکتوریهای تجاری و بانک اطلاعات کسبوکارها",
    "categoryType": "DIRECTORY",
    "canonicalUrl": "https://www.bizapedia.com/",
    "domain": "bizapedia.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:bizapedia.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-23-awesome-founder-communities",
    "name": "Awesome Founder Communities",
    "categoryNumber": 23,
    "categoryName": "دایرکتوری جامع برای کشف منابع بیشتر",
    "categoryType": "COMMUNITY",
    "canonicalUrl": "https://github.com/DirectorySurf/awesome-founder-communities",
    "domain": "github.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:github.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-23-fantastic-slack-channels",
    "name": "Fantastic Slack Channels",
    "categoryNumber": 23,
    "categoryName": "دایرکتوری جامع برای کشف منابع بیشتر",
    "categoryType": "COMMUNITY",
    "canonicalUrl": "https://github.com/glitch-spark/fantastic-slack-channels",
    "domain": "github.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:github.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-23-indie-maker-communities",
    "name": "Indie Maker Communities",
    "categoryNumber": 23,
    "categoryName": "دایرکتوری جامع برای کشف منابع بیشتر",
    "categoryType": "COMMUNITY",
    "canonicalUrl": "https://indiemakerlist.com/communities/",
    "domain": "indiemakerlist.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:indiemakerlist.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-23-openopps-procurement-sources",
    "name": "OpenOpps – Procurement Sources",
    "categoryNumber": 23,
    "categoryName": "دایرکتوری جامع برای کشف منابع بیشتر",
    "categoryType": "COMMUNITY",
    "canonicalUrl": "https://openopps.com/sources/",
    "domain": "openopps.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:openopps.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-23-scouttide-tender-sources",
    "name": "ScoutTide – Tender Sources",
    "categoryNumber": 23,
    "categoryName": "دایرکتوری جامع برای کشف منابع بیشتر",
    "categoryType": "COMMUNITY",
    "canonicalUrl": "https://scouttide.com/",
    "domain": "scouttide.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:scouttide.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-23-github-classified-ads-projects",
    "name": "GitHub Classified Ads Projects",
    "categoryNumber": 23,
    "categoryName": "دایرکتوری جامع برای کشف منابع بیشتر",
    "categoryType": "COMMUNITY",
    "canonicalUrl": "https://github.com/topics/classified-ads",
    "domain": "github.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:github.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  },
  {
    "id": "b-23-social-media-monitoring-projects",
    "name": "Social Media Monitoring Projects",
    "categoryNumber": 23,
    "categoryName": "دایرکتوری جامع برای کشف منابع بیشتر",
    "categoryType": "COMMUNITY",
    "canonicalUrl": "https://github.com/topics/social-media-monitoring",
    "domain": "github.com",
    "countryCode": "GLOBAL",
    "languages": [
      "en"
    ],
    "searchQuery": "site:github.com (\"looking for web developer\" OR \"need a website\" OR \"website redesign\" OR \"hiring web agency\")"
  }
];

export default MASTER_SOURCES_CATALOG;
