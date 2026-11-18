export interface UserPortfolioItem {
  category: "NEXTJS_FULLSTACK" | "ECOMMERCE" | "CORPORATE_WEB" | "BACKEND_API" | "MOBILE_APP" | "WORDPRESS";
  title: string;
  techStack: string;
  url: string;
  highlights: string;
}

export interface UserProfileConfig {
  fullName: string;
  nameFa: string;
  nameEn: string;
  brandOrStudioName: string;
  companyNameFa: string;
  companyNameEn: string;
  title: string;
  titleFa: string;
  email: string;
  phone: string;
  whatsapp: string;
  telegram?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  websiteUrl: string;
  portfolioUrl: string;
  primarySkills: string[];
  bio: string;
  portfolioItems: UserPortfolioItem[];
  pricing: {
    hourlyRateUsd?: string;
    minimumProjectUsd?: string;
    paymentModel: string;
    warrantyDays: number;
  };
  getName(langCode?: string): string;
  getCompanyName(langCode?: string): string;
  getTitle(langCode?: string): string;
}

/**
 * User & Agency Profile Configuration
 * Update this with your real portfolio links, brand name, and credentials.
 */
export const USER_PROFILE: UserProfileConfig = {
  fullName: "Parsa Rahmani",
  nameFa: "پارسا رحمانی",
  nameEn: "Parsa Rahmani",
  brandOrStudioName: process.env.USER_BRAND_NAME || "UrumSima",
  companyNameFa: "شرکت اروم‌سیما",
  companyNameEn: "UrumSima Technologies",
  title: "Technical Lead & Senior Software Engineer",
  titleFa: "مدیر فنی و مهندس ارشد نرم‌افزار",
  email: process.env.USER_EMAIL || "urum.sima.team@gmail.com",
  phone: process.env.USER_PHONE || "+989001406844",
  whatsapp: "+989001406844",
  telegram: process.env.USER_TELEGRAM || "@prahmani082",
  githubUrl: process.env.USER_GITHUB_URL || "https://github.com",
  linkedinUrl: process.env.USER_LINKEDIN_URL || "https://linkedin.com",
  websiteUrl: process.env.USER_WEBSITE_URL || "https://urumsima.com",
  portfolioUrl: "https://prahmani.dev",
  getName(langCode = "en"): string {
    return langCode === "fa" ? this.nameFa : this.nameEn;
  },
  getCompanyName(langCode = "en"): string {
    return langCode === "fa" ? this.companyNameFa : this.companyNameEn;
  },
  getTitle(langCode = "en"): string {
    return langCode === "fa" ? this.titleFa : this.title;
  },
  primarySkills: [
    "Next.js",
    "React",
    "TypeScript",
    "Tailwind CSS",
    "Node.js",
    "Python",
    "PostgreSQL",
    "WordPress",
    "Shopify",
    "REST/GraphQL APIs",
    "UI/UX Design (Figma)",
  ],
  bio: "شرکت فناوری و توسعه نرم‌افزار اروم‌سیما با رهبری فنی پارسا رحمانی، مجری تخصصی وب‌سایت‌های مدرن، سیستم‌های ابری، فروشگاه‌های آنلاین و سامانه‌های سازمانی با بالاترین استانداردهای معماری نرم‌افزار.",
  portfolioItems: [
    {
      category: "NEXTJS_FULLSTACK",
      title: "SaaS Analytics & AI Web Dashboard",
      techStack: "Next.js 15, React 19, TypeScript, Tailwind CSS, PostgreSQL, AI APIs",
      url: process.env.USER_PORTFOLIO_SAAS || "https://github.com",
      highlights: "Real-time interactive dashboard, sub-second latency, microservice architecture, multi-tenant RBAC.",
    },
    {
      category: "ECOMMERCE",
      title: "High-Converting Custom E-Commerce & Storefront",
      techStack: "Shopify Custom Liquid/APIs, WooCommerce, Next.js Commerce, Stripe",
      url: process.env.USER_PORTFOLIO_ECOMMERCE || "https://github.com",
      highlights: "98+ PageSpeed score, custom checkout flow, ERP/CRM synchronization, mobile-first design.",
    },
    {
      category: "CORPORATE_WEB",
      title: "Corporate Web Experience & Brand Portal",
      techStack: "Modern Web, Headless CMS, Webflow/WordPress, Technical SEO",
      url: process.env.USER_PORTFOLIO_CORP || "https://github.com",
      highlights: "Full responsive layout, dynamic motion design, 40%+ increase in client inquiries.",
    },
    {
      category: "BACKEND_API",
      title: "Scalable Microservices & REST/GraphQL API Hub",
      techStack: "Node.js, Express, Python FastAPI, PostgreSQL, Redis, Docker",
      url: process.env.USER_PORTFOLIO_API || "https://github.com",
      highlights: "High concurrency, automated CI/CD pipeline, enterprise-grade security and zero-downtime deployment.",
    },
    {
      category: "MOBILE_APP",
      title: "Cross-Platform Mobile Application",
      techStack: "React Native, Flutter, Firebase, Native Modules",
      url: process.env.USER_PORTFOLIO_MOBILE || "https://github.com",
      highlights: "Seamless iOS and Android delivery, offline sync, push notifications, intuitive touch UX.",
    },
  ],
  pricing: {
    hourlyRateUsd: "35-50",
    minimumProjectUsd: "500",
    paymentModel: "Milestone-based (پرداخت فازبندی‌شده پس از تأیید هر مایلستون)",
    warrantyDays: 30,
  },
};

