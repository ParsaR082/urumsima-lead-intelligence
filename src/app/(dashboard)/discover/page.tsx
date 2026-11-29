"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import CustomExportHub from "@/components/discovery/custom-export-hub";
import {
  Compass,
  Play,
  Square,
  RefreshCw,
  Globe,
  Building2,
  Radio,
  CheckCircle2,
  AlertCircle,
  Loader2,
  MapPin,
  ExternalLink,
  Briefcase,
  Layers,
  Zap,
  Activity,
  Phone,
  Mail,
  Instagram,
  MessageCircle,
  TrendingUp,
  Clock,
  Sparkles,
  Search,
  Share2,
  FileSpreadsheet,
  Filter,
} from "lucide-react";

const TARGET_COUNTRIES = [
  {
    code: "AUTO",
    nameFa: "🌐 انتخاب هوشمند بهترین بازارهای جهان (Global Auto-Pilot)",
    desc: "چرخش پیوسته بین برترین بازارهای پربازده جهان: آلمان، امارات متحده عربی، انگلستان، ایالات متحده، کانادا، ترکیه، ایران",
  },
  {
    code: "DE",
    nameFa: "🇩🇪 آلمان (Germany - سراسر کشور)",
    desc: "پیمایش خودکار بیش از ۵۰ کلان‌شهر اقتصادی و قطب تجاری آلمان (برلین، مونیخ، هامبورگ، کلن، فرانکفورت و...)",
  },
  {
    code: "AE",
    nameFa: "🇦🇪 امارات متحده عربی (UAE - دبی، ابوظبی و سراسر امارات)",
    desc: "پیمایش مستمر دبی، ابوظبی، شارجه، عجمان، راس‌الخیمه و مناطق آزاد تجاری",
  },
  {
    code: "GB",
    nameFa: "🇬🇧 انگلستان (United Kingdom - سراسر کشور)",
    desc: "پیمایش کلان‌شهرهای تجاری بریتانیا: لندن، منچستر، بیرمنگام، لیدز، ادینبرو و...",
  },
  {
    code: "US",
    nameFa: "🇺🇸 ایالات متحده آمریکا (United States)",
    desc: "پیمایش ایالات تجاری و مراکز پرجمعیت: نیویورک، لس‌آنجلس، شیکاگو، میامی، دالاس و...",
  },
  {
    code: "CA",
    nameFa: "🇨🇦 کانادا (Canada)",
    desc: "پیمایش تورنتو، ونکوور، مونترال، کلگری، اتاوا و ادمونتون",
  },
  {
    code: "TR",
    nameFa: "🇹🇷 ترکیه (Turkey)",
    desc: "پیمایش استانبول، آنکارا، ازمیر، بورسا، آنتالیا و قطب‌های صنعتی",
  },
  {
    code: "IR",
    nameFa: "🇮🇷 ایران (Iran)",
    desc: "پیمایش مراکز تجاری و تولیدی تهران، اصفهان، مشهد، شیراز، تبریز، کرج، ارومیه و رشت",
  },
  {
    code: "FR",
    nameFa: "🇫🇷 فرانسه (France)",
    desc: "پیمایش پاریس، لیون، مارسی، تولوز، نیس و قطب‌های تجاری",
  },
  {
    code: "AU",
    nameFa: "🇦🇺 استرالیا (Australia)",
    desc: "پیمایش سیدنی، ملبورن، بریزبن، پرث و آدلاید",
  },
];

const INDUSTRIES = [
  {
    key: "all_industries",
    nameFa: "🌐 تمامی اصناف و حوزه‌ها (چرخش هوشمند بین کل رسته‌ها)",
  },
  {
    key: "medical_clinics",
    nameFa: "🏥 کلینیک‌های دندانپزشکی، پزشکی و سلامت (High Budget)",
  },
  {
    key: "law_finance",
    nameFa: "⚖️ دفاتر وکالت، حقوقی و مشاوره مالی (Legal & Finance)",
  },
  {
    key: "architecture_construction",
    nameFa: "🏗️ شرکت‌های ساختمانی، معماری و دکوراسیون (Architecture & Build)",
  },
  {
    key: "boutiques_fashion",
    nameFa: "👗 فروشگاه‌های پوشاک، کیف، کفش و مد (Boutiques & Fashion)",
  },
  {
    key: "hospitality_tourism",
    nameFa: "🏨 هتل‌ها، رستوران‌های لوکس و تشریفات (Hotels & Dining)",
  },
  {
    key: "industrial_manufacturing",
    nameFa: "⚙️ کارخانجات، کارگاه‌ها و صنایع تولیدی (Industrial & Factory)",
  },
  {
    key: "automotive",
    nameFa: "🚗 خودرو، نمایشگاه‌ها و خدمات تعمیرگاهی (Automotive & Dealers)",
  },
  {
    key: "import_export_logistics",
    nameFa: "🚢 بازرگانی، واردات، صادرات و ترخیص کالا (Trading & Logistics)",
  },
];

export default function DiscoverBusinessPage() {
  const [engineStatus, setEngineStatus] = useState<any>(null);
  const [recentLeads, setRecentLeads] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [sendingReport, setSendingReport] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"RADAR" | "EXPORT">("RADAR");

  // Form controls
  const [selectedCountryCode, setSelectedCountryCode] = useState("AUTO");
  const [selectedIndustryKey, setSelectedIndustryKey] = useState("all_industries");
  const [keywords, setKeywords] = useState("");

  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/business/engine/status");
      const data = await res.json();
      if (res.ok && data.success) {
        setEngineStatus(data.status);
        if (Array.isArray(data.recentLeads)) setRecentLeads(data.recentLeads);
        if (Array.isArray(data.history)) setHistory(data.history);
      }
    } catch {
      // Ignore background poll errors
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
    if (typeof window !== "undefined") {
      const tab = new URLSearchParams(window.location.search).get("tab");
      if (tab === "export") {
        setViewMode("EXPORT");
      }
    }
  }, [fetchStatus]);

  // Live polling every 3.5 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      fetchStatus();
    }, 3500);
    return () => clearInterval(timer);
  }, [fetchStatus]);

  async function handleStartEngine() {
    setActionLoading(true);
    try {
      const kwList = keywords
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean);

      const res = await fetch("/api/business/engine/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          countryScope: selectedCountryCode,
          industryKey: selectedIndustryKey,
          keywords: kwList,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "خطا در استارت موتور کاوش");

      setEngineStatus(data.status);
      setMessage("موتور کاوش نامحدود با موفقیت فعال شد و در حال جستجو است.");
      setTimeout(() => setMessage(null), 4000);
      await fetchStatus();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  }

  async function handleStopEngine() {
    setActionLoading(true);
    try {
      const res = await fetch("/api/business/engine/stop", {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "خطا در توقف موتور کاوش");

      setEngineStatus(data.status);
      setMessage("موتور کاوش کسب‌وکارها متوقف شد.");
      setTimeout(() => setMessage(null), 4000);
      await fetchStatus();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  }

  async function handleSendReportNow() {
    setSendingReport(true);
    try {
      const res = await fetch("/api/business/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipientPhone: "989339455473" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "خطا در ارسال گزارش به واتساپ");
      setMessage(`فایل اکسل/CSV با موفقیت به شماره ۹۸۹۳۳۹۴۵۵۴۷۳+ ارسال شد (${data.result?.recordCount || 0} کسب‌وکار).`);
      setTimeout(() => setMessage(null), 5000);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSendingReport(false);
    }
  }

  async function handleResetCooldowns() {
    if (!confirm("آیا مایلید قفل زمانی ۷ روزه شهرها برای بازه انتخابی پاکسازی شود تا بلافاصله از نو کاوش شوند؟")) return;
    setActionLoading(true);
    try {
      const res = await fetch("/api/business/engine/reset-cooldowns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ countryCode: selectedCountryCode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "خطا در پاکسازی قفل زمانی");
      setMessage(data.message || "قفل زمانی شهرها با موفقیت پاکسازی شد.");
      setTimeout(() => setMessage(null), 5000);
      await fetchStatus();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  }

  const isRunning = Boolean(engineStatus?.isRunning);

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* Top Breadcrumb & Alerts */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Link href="/dashboard" className="hover:text-white transition">
            داشبورد
          </Link>
          <span>/</span>
          <span className="text-slate-300 font-medium">موتور اول: کاوشگر پیوسته کسب‌وکارها (Business Leads Engine)</span>
        </div>

        {message && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{message}</span>
          </div>
        )}
      </div>

      {/* Hero Control Console Card */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                <Compass className="w-3.5 h-3.5 text-blue-400" />
                <span>موتور اول: کشف لید و کسب‌وکارهای نیازمند وب‌سایت</span>
              </span>

              {isRunning ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 animate-pulse">
                  <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                  <span>در حال کاوش پیوسته و نامحدود (Active)</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-800 text-slate-400 border border-slate-700">
                  <span className="w-2 h-2 rounded-full bg-slate-500"></span>
                  <span>آماده برای کاوش (Idle)</span>
                </span>
              )}
            </div>

            <h1 className="text-2xl font-bold text-white leading-tight">
              کاوشگر نامحدود و پیوسته کسب‌وکارهای هدف
            </h1>
            <p className="text-xs text-slate-400 leading-relaxed">
              این موتور بدون هیچ‌گونه محدودیت عددی یا زمانی، به صورت خودکار سراسر کشورها و کلان‌شهرهای تجاری جهان را پیمایش کرده، کسب‌وکارهای فاقد وب‌سایت یا نیازمند بازطراحی را به همراه تلفن، واتساپ و شبکه‌های اجتماعی استخراج و وارد پایپ‌لاین فروش می‌کند.
            </p>
          </div>

          {/* Actions: Start/Stop & Manual CSV Export */}
          <div className="flex flex-wrap items-center gap-3 self-end md:self-center">
            <button
              onClick={() => setViewMode(viewMode === "EXPORT" ? "RADAR" : "EXPORT")}
              className={`flex items-center gap-2 px-4 py-3 rounded-xl border text-xs font-semibold transition shadow-md ${
                viewMode === "EXPORT"
                  ? "bg-emerald-600 text-white border-emerald-500 shadow-emerald-600/20"
                  : "bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700"
              }`}
              title="مرکز پیشرفته فیلتر و خروجی سفارشی (بر اساس کشور، وب‌سایت، اینستاگرام، بازه زمانی و...)"
            >
              <Filter className="w-4 h-4 text-emerald-400" />
              <span>{viewMode === "EXPORT" ? "بازگشت به رادار کاوش" : "مرکز فیلتر و خروجی سفارشی"}</span>
            </button>

            <button
              onClick={handleSendReportNow}
              disabled={sendingReport}
              className="flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition shadow-md disabled:opacity-50"
              title="ارسال فایل کامل CSV تمام کسب‌وکارهای کشف‌شده به شماره ۹۸۹۱۴۵۱۲+ در واتساپ"
            >
              {sendingReport ? (
                <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
              ) : (
                <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              )}
              <span>{sendingReport ? "در حال ارسال به واتساپ..." : "ارسال گزارش روزانه به واتساپ"}</span>
            </button>

            <button
              onClick={handleResetCooldowns}
              disabled={actionLoading}
              className="flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-semibold transition shadow-md disabled:opacity-50"
              title="پاکسازی قفل زمانی ۷ روزه شهرها برای کاوش سریع و مجدد"
            >
              <RefreshCw className="w-4 h-4 text-amber-400" />
              <span>پاکسازی قفل شهرها</span>
            </button>

            {isRunning ? (
              <button
                onClick={handleStopEngine}
                disabled={actionLoading}
                className="flex items-center gap-2.5 px-6 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-sm shadow-lg shadow-red-600/20 transition-all disabled:opacity-50"
              >
                {actionLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Square className="w-4 h-4 fill-current" />
                )}
                <span>توقف کاوش (Stop Engine)</span>
              </button>
            ) : (
              <button
                onClick={handleStartEngine}
                disabled={actionLoading}
                className="flex items-center gap-2.5 px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-500 hover:to-blue-500 text-white font-bold text-sm shadow-lg shadow-emerald-600/25 transition-all disabled:opacity-50"
              >
                {actionLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Play className="w-4 h-4 fill-current" />
                )}
                <span>آغاز کاوش نامحدود و پیوسته (Start Unlimited)</span>
              </button>
            )}
          </div>
        </div>

        {/* Live Metrics Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
            <span className="text-[11px] text-slate-400 block mb-1 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-blue-400" />
              کل کسب‌وکارهای ثبت‌شده در دیتابیس
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-bold text-white font-mono">
                {engineStatus?.totalLeadsInDb?.toLocaleString("fa-IR") ?? "۳,۳۳۳"}
              </span>
              <span className="text-[10px] text-emerald-400 font-medium">
                ({engineStatus?.newLeadsTotal ?? 0}+ در این نشست)
              </span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
            <span className="text-[11px] text-slate-400 block mb-1 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-purple-400" />
              استخراج زنده در نشست جاری
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-bold text-purple-300 font-mono">
                {engineStatus?.discoveredTotal ?? 0}
              </span>
              <span className="text-[10px] text-slate-500">حجم پردازش رادار</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
            <span className="text-[11px] text-slate-400 block mb-1 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-emerald-400" />
              شهرهای پیمایش‌شده
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-bold text-emerald-400 font-mono">
                {engineStatus?.citiesTraversedCount ?? 0}
              </span>
              <span className="text-[10px] text-emerald-400/80 font-medium">کول‌داون ۷ روزه 🛡️</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
            <span className="text-[11px] text-slate-400 block mb-1 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-cyan-400" />
              موقعیت زنده پردازش فعلی
            </span>
            <span className="text-sm font-semibold text-cyan-300 truncate block mt-1">
              {engineStatus?.currentCity || "—"} ({engineStatus?.currentCountry?.split(" ")[0] || "جهانی"})
            </span>
            <span className="text-[10px] text-slate-400 truncate block mt-0.5">
              رسته: {engineStatus?.currentIndustry || "تمامی اصناف"}
            </span>
          </div>
        </div>

        {/* Schedule & Auto-Pilot Info Box */}
        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-300">
            <Clock className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              <strong>گزارش روزانه ۱۸:۰۰:</strong> فایل کامل CSV هر روز ساعت ۶ عصر به شماره <strong>+989339455473</strong> ارسال می‌شود.
            </span>
          </div>

          <div className="flex items-center gap-2 text-purple-300">
            <Sparkles className="w-4 h-4 text-purple-400 shrink-0" />
            <span>
              <strong>تحلیل خودکار Gemini:</strong> فرصت‌های پرپتانسیل بی‌درنگ ارزیابی و پیام جزئیات آن به واتساپ شما فرستاده می‌شود.
            </span>
          </div>

          <div className="flex items-center gap-2 text-cyan-300">
            <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>
              <strong>فیلتر هوشمند ضدتکراری (کول‌داون ۷ روزه):</strong> هر شهر پس از اسکن تا ۱ هفته علامت‌گذاری شده و از جستجوی تکراری رد می‌شود.
            </span>
          </div>
        </div>

        {/* Live Running Banner */}
        {isRunning && (
          <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-between text-xs text-blue-300">
            <div className="flex items-center gap-2">
              <Radio className="w-4 h-4 text-cyan-400 animate-pulse" />
              <span>
                موتور در حال چرخش خودکار است: در هر تیک یک کلان‌شهر و یک صنف تجاری جدید کاوش و به فرصت‌های یکپارچه اضافه می‌شود.
              </span>
            </div>
            <span className="text-[11px] font-mono text-cyan-400">
              قلمرو: {engineStatus?.countryName}
            </span>
          </div>
        )}
      </div>

      {/* Navigation Mode Tabs */}
      <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
        <button
          onClick={() => setViewMode("RADAR")}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition ${
            viewMode === "RADAR"
              ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20"
              : "text-slate-400 hover:text-white hover:bg-slate-800"
          }`}
        >
          <Radio className="w-4 h-4" />
          <span>رادار و کاوشگر پیوسته (Live Radar & Engine)</span>
        </button>

        <button
          onClick={() => setViewMode("EXPORT")}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition ${
            viewMode === "EXPORT"
              ? "bg-emerald-600 text-white shadow-lg shadow-emerald-600/20"
              : "text-slate-400 hover:text-white hover:bg-slate-800"
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>مرکز جامع فیلتر و خروجی اکسل/CSV (Custom Export Hub) ⭐</span>
        </button>
      </div>

      {viewMode === "EXPORT" ? (
        <CustomExportHub />
      ) : (
        <>
          {/* Scope Settings Form */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-5">
        <h2 className="text-sm font-semibold text-white flex items-center gap-2">
          <Layers className="w-4 h-4 text-blue-400" />
          تنظیمات قلمرو و اصناف هدف کاوشگر
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Country Selection */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-300">
              قلمرو جغرافیایی (کشور مقصد یا حالت خودکار جهانی)
            </label>
            <select
              value={selectedCountryCode}
              disabled={isRunning}
              onChange={(e) => setSelectedCountryCode(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-xs focus:outline-none focus:border-blue-500 disabled:opacity-50"
            >
              {TARGET_COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.nameFa}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-500 mt-1">
              {TARGET_COUNTRIES.find((c) => c.code === selectedCountryCode)?.desc}
            </p>
          </div>

          {/* Industry Selection */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-300">
              صنعت و رسته تجاری هدف
            </label>
            <select
              value={selectedIndustryKey}
              disabled={isRunning}
              onChange={(e) => setSelectedIndustryKey(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-xs focus:outline-none focus:border-blue-500 disabled:opacity-50"
            >
              {INDUSTRIES.map((ind) => (
                <option key={ind.key} value={ind.key}>
                  {ind.nameFa}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-500 mt-1">
              با انتخاب «تمامی اصناف»، موتور بین تمامی رسته‌های پربازده چرخش خودکار انجام می‌دهد.
            </p>
          </div>
        </div>

        {/* Keywords */}
        <div className="space-y-1.5 pt-2 border-t border-slate-800">
          <label className="block text-xs font-semibold text-slate-300">
            کلمات کلیدی اختصاصی اضافی (اختیاری - با ویرگول جدا کنید)
          </label>
          <input
            type="text"
            value={keywords}
            disabled={isRunning}
            onChange={(e) => setKeywords(e.target.value)}
            placeholder="مثال: boutique, cafe, dental, lawyer, luxury, hotel"
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-blue-500 disabled:opacity-50 font-mono ltr text-right"
          />
        </div>
      </div>

      {/* Live Discovered Leads Stream */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-blue-400" />
            <h2 className="text-sm font-semibold text-white">
              آخرین کسب‌وکارهای کشف‌شده زنده در سیستم ({recentLeads.length} لید اخیر)
            </h2>
          </div>

          <Link
            href="/opportunities?type=BUSINESS_LEAD"
            className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1 transition"
          >
            <span>مشاهده همه در فرصت‌های یکپارچه</span>
            <ExternalLink className="w-3 h-3" />
          </Link>
        </div>

        {recentLeads.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {recentLeads.map((opp: any) => {
              const b = opp.businessLead;
              return (
                <div
                  key={opp.id}
                  className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition shadow-lg space-y-3.5 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[11px] font-medium">
                        {b?.industrySector || "کسب‌وکار محلی"}
                      </span>
                      <span className="text-slate-400 text-[11px] flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-500" />
                        {opp.city || "—"}، {opp.countryName || "جهانی"}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-white leading-snug line-clamp-1">
                      {opp.title}
                    </h3>

                    {/* Website status */}
                    <div className="text-xs">
                      {b?.officialWebsiteUrl ? (
                        <a
                          href={b.officialWebsiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-cyan-400 hover:underline flex items-center gap-1 font-mono text-[11px] ltr text-right truncate"
                        >
                          <Globe className="w-3 h-3 shrink-0" />
                          <span className="truncate">{b.officialWebsiteUrl}</span>
                        </a>
                      ) : (
                        <span className="text-amber-400 text-[11px] flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" />
                          فاقد وب‌سایت (فرصت ویژه طراحی وب)
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Contacts Toolbar */}
                  <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 text-slate-400">
                      {b?.phone && (
                        <a
                          href={`tel:${b.phone}`}
                          title={`تماس: ${b.phone}`}
                          className="p-1.5 rounded-lg bg-slate-800 hover:text-white transition"
                        >
                          <Phone className="w-3.5 h-3.5 text-green-400" />
                        </a>
                      )}
                      {b?.whatsappPhone && (
                        <a
                          href={`https://wa.me/${b.whatsappPhone.replace(/[^0-9]/g, "")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`واتساپ: ${b.whatsappPhone}`}
                          className="p-1.5 rounded-lg bg-slate-800 hover:text-white transition"
                        >
                          <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                        </a>
                      )}
                      {b?.email && (
                        <a
                          href={`mailto:${b.email}`}
                          title={`ایمیل: ${b.email}`}
                          className="p-1.5 rounded-lg bg-slate-800 hover:text-white transition"
                        >
                          <Mail className="w-3.5 h-3.5 text-blue-400" />
                        </a>
                      )}
                      {b?.instagramUrl && (
                        <a
                          href={b.instagramUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="اینستاگرام"
                          className="p-1.5 rounded-lg bg-slate-800 hover:text-white transition"
                        >
                          <Instagram className="w-3.5 h-3.5 text-pink-400" />
                        </a>
                      )}
                    </div>

                    <Link
                      href={`/opportunities/${opp.id}`}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition border border-slate-700 flex items-center gap-1"
                    >
                      <span>مشاهده پرونده</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center text-slate-500 text-xs space-y-2">
            <Compass className="w-8 h-8 mx-auto text-slate-600 animate-pulse" />
            <p>هنوز سرنخی در جلسه فعلی کاوش نشده است. دکمه «آغاز کاوش نامحدود و پیوسته» را در بالای صفحه کلیک کنید.</p>
          </div>
        )}
      </div>

      {/* History of Traversed Cities */}
      {history.length > 0 && (
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-3">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-slate-400" />
            تاریخچه آخرین شهرهای پیمایش‌شده توسط موتور
          </h2>

          <div className="divide-y divide-slate-800/80 text-xs">
            {history.slice(0, 8).map((h: any, idx: number) => (
              <div key={idx} className="py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <MapPin className="w-3.5 h-3.5 text-blue-400" />
                  <span className="font-semibold text-white">{h.city}</span>
                  <span className="text-slate-400">({h.country})</span>
                  <span className="text-slate-500 text-[11px]">• رسته: {h.industry}</span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-emerald-400 font-mono font-medium">
                    +{h.newCount} لید جدید
                  </span>
                  <span className="text-slate-500 font-mono text-[11px]">
                    {new Date(h.timestamp).toLocaleTimeString("fa-IR")}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
}
