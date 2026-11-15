"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  FolderGit2,
  Sparkles,
  AlertCircle,
  Loader2,
  Briefcase,
  ExternalLink,
  Activity,
  Radio,
  FileSpreadsheet,
  Download,
  RefreshCw,
  Search,
  Play,
  Calendar,
  Layers,
} from "lucide-react";

const SKILL_TAGS = [
  "Next.js",
  "React",
  "TypeScript",
  "Node.js",
  "Tailwind CSS",
  "Fullstack",
  "Python",
  "GraphQL",
  "PostgreSQL",
  "UI/UX Design",
  "E-Commerce",
  "API Integration",
];

export default function GlobalProjectDiscoveryDashboard() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"overview" | "opportunities" | "sources" | "reports" | "campaign">("overview");

  // Overview state
  const [overview, setOverview] = useState<any>(null);

  // Opportunities state
  const [opportunities, setOpportunities] = useState<any[]>([]);
  const [totalOpps, setTotalOpps] = useState(0);
  const [oppSearch, setOppSearch] = useState("");
  const [oppCountry, setOppCountry] = useState("ALL");
  const [oppStatus, setOppStatus] = useState("ALL");
  const [loadingOpps, setLoadingOpps] = useState(false);

  // Sources state
  const [sources, setSources] = useState<any[]>([]);
  const [checkingSource, setCheckingSource] = useState<string | null>(null);

  // Reports state
  const [reports, setReports] = useState<any[]>([]);
  const [loadingReports, setLoadingReports] = useState(false);
  const [generatingReport, setGeneratingReport] = useState(false);

  // Manual campaign state
  const [name, setName] = useState("");
  const [selectedSkills, setSelectedSkills] = useState<string[]>(["Next.js", "React", "TypeScript", "Node.js"]);
  const [customKeyword, setCustomKeyword] = useState("");
  const [budgetMin, setBudgetMin] = useState<number | "">("");
  const [budgetMax, setBudgetMax] = useState<number | "">("");
  const [currency] = useState("EUR");
  const [maxResults] = useState(50);
  const [campaignLoading, setCampaignLoading] = useState(false);
  const [campaignError, setCampaignError] = useState<string | null>(null);

  // 1. Fetch Overview
  const fetchOverview = useCallback(async () => {
    try {
      const res = await fetch("/api/projects/overview");
      const data = await res.json();
      setOverview(data);
    } catch {
      // ignore
    }
  }, []);

  // 2. Fetch Opportunities
  const fetchOpportunities = useCallback(async () => {
    setLoadingOpps(true);
    try {
      const params = new URLSearchParams({
        search: oppSearch,
        country: oppCountry,
        status: oppStatus,
        limit: "20",
      });
      const res = await fetch(`/api/projects/opportunities?${params.toString()}`);
      const json = await res.json();
      setOpportunities(json.data || []);
      setTotalOpps(json.meta?.total || 0);
    } catch {
      // ignore
    } finally {
      setLoadingOpps(false);
    }
  }, [oppSearch, oppCountry, oppStatus]);

  // 3. Fetch Sources
  const fetchSources = useCallback(async () => {
    try {
      const res = await fetch("/api/projects/sources");
      const json = await res.json();
      setSources(json.sources || []);
    } catch {
      // ignore
    }
  }, []);

  // 4. Fetch Reports
  const fetchReports = useCallback(async () => {
    setLoadingReports(true);
    try {
      const res = await fetch("/api/projects/reports");
      const json = await res.json();
      setReports(json.reports || []);
    } catch {
      // ignore
    } finally {
      setLoadingReports(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  useEffect(() => {
    if (activeTab === "opportunities") fetchOpportunities();
    if (activeTab === "sources") fetchSources();
    if (activeTab === "reports") fetchReports();
  }, [activeTab, fetchOpportunities, fetchSources, fetchReports]);

  // Toggle Source active state
  async function handleToggleSource(sourceKey: string, currentEnabled: boolean) {
    try {
      await fetch(`/api/projects/sources/${sourceKey}/toggle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: !currentEnabled }),
      });
      fetchSources();
      fetchOverview();
    } catch {
      // ignore
    }
  }

  // Trigger manual source check
  async function handleCheckSource(sourceKey: string) {
    setCheckingSource(sourceKey);
    try {
      await fetch(`/api/projects/sources/${sourceKey}/check`, { method: "POST" });
      fetchSources();
      fetchOverview();
    } catch {
      // ignore
    } finally {
      setCheckingSource(null);
    }
  }

  // Generate Daily Report
  async function handleGenerateReport(force = false) {
    setGeneratingReport(true);
    try {
      await fetch("/api/projects/reports/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ forceRegenerate: force }),
      });
      fetchReports();
      fetchOverview();
    } catch {
      // ignore
    } finally {
      setGeneratingReport(false);
    }
  }

  // Handle Manual Campaign Submit
  async function handleCampaignSubmit(e: React.FormEvent) {
    e.preventDefault();
    setCampaignError(null);
    setCampaignLoading(true);

    const campaignName = name.trim() || `کشف پروژه‌ها - ${selectedSkills.slice(0, 3).join(", ")}`;
    const allKeywords = [...selectedSkills];
    if (customKeyword.trim()) allKeywords.push(customKeyword.trim());

    try {
      const res = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: campaignName,
          discoveryMode: "PROJECT",
          geographyMode: "WORLDWIDE",
          countryCode: "GLOBAL",
          countryName: "Worldwide",
          city: "All",
          keywords: allKeywords,
          serviceCategories: selectedSkills,
          providerKeys: ["PRJ-F04", "PRJ-F05"],
          budgetMin: budgetMin !== "" ? Number(budgetMin) : null,
          budgetMax: budgetMax !== "" ? Number(budgetMax) : null,
          currency,
          maxResults: Number(maxResults),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "خطا در ایجاد کمپین");
      router.push("/opportunities?type=PROJECT");
    } catch (err: any) {
      setCampaignError(err.message);
    } finally {
      setCampaignLoading(false);
    }
  }

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8" dir="rtl">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-600/10 text-purple-400 border border-purple-500/20">
              <FolderGit2 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                موتور پایش جهانی پروژه‌ها و تقاضا
                <span className="text-xs font-mono bg-emerald-500/20 text-emerald-300 px-2.5 py-0.5 rounded-full border border-emerald-500/30 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Always-On VPS Engine
                </span>
              </h1>
              <p className="text-sm text-slate-400 mt-1">
                پایش پیوسته بازارهای فریلنسری، آگهی‌های طبقه‌بندی‌شده، انجمن‌ها و مناقصات سراسر جهان با گزارش روزانه ۱۸:۰۰ به وقت تهران
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => handleGenerateReport(true)}
            disabled={generatingReport}
            className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-xl border border-slate-700 transition"
          >
            {generatingReport ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileSpreadsheet className="w-4 h-4 text-emerald-400" />}
            تولید دستی گزارش ۱۸:۰۰
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-3 overflow-x-auto">
        <button
          onClick={() => setActiveTab("overview")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition ${
            activeTab === "overview"
              ? "bg-purple-600 text-white shadow-lg shadow-purple-600/20"
              : "text-slate-400 hover:text-white hover:bg-slate-800/60"
          }`}
        >
          <Activity className="w-4 h-4" />
          پایش و وضعیت مانیتورینگ
        </button>

        <button
          onClick={() => setActiveTab("opportunities")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition ${
            activeTab === "opportunities"
              ? "bg-purple-600 text-white shadow-lg shadow-purple-600/20"
              : "text-slate-400 hover:text-white hover:bg-slate-800/60"
          }`}
        >
          <Briefcase className="w-4 h-4" />
          فرصت‌های کشف‌شده ({totalOpps})
        </button>

        <button
          onClick={() => setActiveTab("sources")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition ${
            activeTab === "sources"
              ? "bg-purple-600 text-white shadow-lg shadow-purple-600/20"
              : "text-slate-400 hover:text-white hover:bg-slate-800/60"
          }`}
        >
          <Radio className="w-4 h-4" />
          مدیریت منابع و فیدها ({sources.length || 8})
        </button>

        <button
          onClick={() => setActiveTab("reports")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition ${
            activeTab === "reports"
              ? "bg-purple-600 text-white shadow-lg shadow-purple-600/20"
              : "text-slate-400 hover:text-white hover:bg-slate-800/60"
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          گزارش‌های روزانه ۱۸:۰۰ ({reports.length})
        </button>

        <button
          onClick={() => setActiveTab("campaign")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition ${
            activeTab === "campaign"
              ? "bg-purple-600 text-white shadow-lg shadow-purple-600/20"
              : "text-slate-400 hover:text-white hover:bg-slate-800/60"
          }`}
        >
          <Sparkles className="w-4 h-4" />
          ایجاد کمپین دستی
        </button>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400 font-medium">کشف‌شده امروز (پنجره ۱۸:۰۰ تهران)</span>
                <span className="p-2 rounded-lg bg-blue-500/10 text-blue-400">
                  <Briefcase className="w-4 h-4" />
                </span>
              </div>
              <div className="text-3xl font-bold text-white mt-3">
                {overview?.newOpportunitiesToday ?? 0}
              </div>
              <div className="text-xs text-slate-500 mt-2 flex items-center gap-1">
                <span>بازه: ۰۰:۰۰ تا ۱۸:۰۰ تهران</span>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400 font-medium">فرصت‌های با اولویت بالا (۷۰+)</span>
                <span className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
                  <Sparkles className="w-4 h-4" />
                </span>
              </div>
              <div className="text-3xl font-bold text-emerald-400 mt-3">
                {overview?.highPriorityToday ?? 0}
              </div>
              <div className="text-xs text-slate-500 mt-2 flex items-center gap-1">
                <span>آماده ارسال نوتیفیکیشن فوری</span>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400 font-medium">منابع پایش فعال</span>
                <span className="p-2 rounded-lg bg-purple-500/10 text-purple-400">
                  <Radio className="w-4 h-4" />
                </span>
              </div>
              <div className="text-3xl font-bold text-white mt-3">
                {overview?.activeSources ?? 8} <span className="text-sm font-normal text-slate-500">/ {overview?.totalSources ?? 8}</span>
              </div>
              <div className="text-xs text-slate-500 mt-2 flex items-center gap-1">
                <span>{overview?.failedSources ?? 0} منبع در حالت خطا یا قطع</span>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400 font-medium">هشدارهای در انتظار ارسال</span>
                <span className="p-2 rounded-lg bg-amber-500/10 text-amber-400">
                  <Activity className="w-4 h-4" />
                </span>
              </div>
              <div className="text-3xl font-bold text-white mt-3">
                {overview?.pendingNotifications ?? 0}
              </div>
              <div className="text-xs text-slate-500 mt-2 flex items-center gap-1">
                <span>تلگرام و ایمیل خودکار</span>
              </div>
            </div>
          </div>

          {/* Engine Status & Schedule Banner */}
          <div className="p-6 rounded-2xl bg-gradient-to-r from-purple-950/40 via-slate-900 to-slate-900 border border-purple-500/20 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-emerald-400 animate-ping" />
                <h3 className="text-lg font-bold text-white">پایش ۲۴/۷ سرور VPS فعال است</h3>
              </div>
              <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
                موتور پایش به صورت خودکار فیدها و منابع Upwork، Remotive، Arbeitnow، Craigslist، Reddit، Hacker News و مناقصات اتحادیه اروپا (TED) را در بازه‌های زمانی مستقل مانیتور کرده و هر روز رأس ساعت ۱۸:۰۰ به وقت تهران گزارش CSV حاوی تمام رکوردهای واجد شرایط را تولید می‌کند.
              </p>
            </div>
            <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 text-center min-w-[200px]">
              <span className="text-xs text-slate-400 block">گزارش روزانه بعدی</span>
              <span className="text-xl font-mono font-bold text-purple-400 block mt-1">۱۸:۰۰ Asia/Tehran</span>
              <span className="text-xs text-slate-500 block mt-1">امروز: {overview?.todayWindow?.dateStr || "1405/08/25"}</span>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: OPPORTUNITIES */}
      {activeTab === "opportunities" && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-wrap gap-3 items-center justify-between">
            <div className="flex items-center gap-2 flex-1 min-w-[280px]">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="جستجو در عنوان فارسی، اصلی یا توضیحات..."
                value={oppSearch}
                onChange={(e) => setOppSearch(e.target.value)}
                className="bg-transparent border-none text-white text-sm focus:outline-none w-full"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={oppCountry}
                onChange={(e) => setOppCountry(e.target.value)}
                className="bg-slate-800 border border-slate-700 text-slate-300 text-xs rounded-xl px-3 py-2"
              >
                <option value="ALL">همه کشورها</option>
                <option value="GLOBAL">جهانی (Worldwide)</option>
                <option value="DE">آلمان (Germany)</option>
                <option value="US">ایالات متحده (USA)</option>
                <option value="EU">اتحادیه اروپا (EU)</option>
                <option value="IR">ایران (Iran)</option>
              </select>

              <select
                value={oppStatus}
                onChange={(e) => setOppStatus(e.target.value)}
                className="bg-slate-800 border border-slate-700 text-slate-300 text-xs rounded-xl px-3 py-2"
              >
                <option value="ALL">همه وضعیت‌ها</option>
                <option value="HIGH_PRIORITY">اولویت بالا</option>
                <option value="QUALIFIED">واجد شرایط</option>
                <option value="NEW">جدید</option>
                <option value="NEEDS_REVIEW">نیازمند بررسی</option>
              </select>

              <button
                onClick={() => fetchOpportunities()}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Opportunities Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
            {loadingOpps ? (
              <div className="p-12 text-center text-slate-400">
                <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-purple-400" />
                در حال بارگذاری فرصت‌های کشف‌شده...
              </div>
            ) : opportunities.length === 0 ? (
              <div className="p-12 text-center text-slate-400">
                فرصتی با فیلترهای مشخص‌شده یافت نشد.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right text-sm">
                  <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800 text-xs">
                    <tr>
                      <th className="p-4">عنوان و شرح فارسی</th>
                      <th className="p-4">منبع و کشور</th>
                      <th className="p-4">بودجه</th>
                      <th className="p-4">امتیاز تناسب</th>
                      <th className="p-4">زمان کشف</th>
                      <th className="p-4">عملیات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {opportunities.map((opp) => (
                      <tr key={opp.id} className="hover:bg-slate-800/30 transition">
                        <td className="p-4 max-w-md">
                          <span className="font-bold text-white block text-sm">
                            {opp.titleFa || opp.title}
                          </span>
                          <span className="text-xs text-slate-400 font-mono block mt-1 line-clamp-1">
                            {opp.title}
                          </span>
                        </td>
                        <td className="p-4 text-xs">
                          <span className="bg-purple-500/10 text-purple-300 px-2 py-0.5 rounded border border-purple-500/20 inline-block mb-1">
                            {opp.projectListing?.sourcePlatform || "پایش"}
                          </span>
                          <div className="text-slate-400">{opp.countryName || opp.countryCode || "جهانی"}</div>
                        </td>
                        <td className="p-4 text-xs text-emerald-400 font-mono">
                          {opp.projectListing?.budgetMin || opp.projectListing?.budgetMax
                            ? `${opp.projectListing.budgetMin || ""} - ${opp.projectListing.budgetMax || ""} ${opp.projectListing.currency || "EUR"}`
                            : "نامشخص"}
                        </td>
                        <td className="p-4">
                          <span className={`px-2 py-1 rounded text-xs font-bold ${
                            (opp.scoreOverall ?? 0) >= 70
                              ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                              : "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                          }`}>
                            {opp.scoreOverall ?? 0}/100
                          </span>
                        </td>
                        <td className="p-4 text-xs text-slate-400 font-mono">
                          {new Date(opp.createdAt).toLocaleDateString("fa-IR")}
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            {opp.projectListing?.originalUrl && (
                              <a
                                href={opp.projectListing.originalUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                                title="مشاهده آگهی اصلی"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </a>
                            )}
                            <Link
                              href={`/opportunities/${opp.id}`}
                              className="p-1.5 rounded-lg bg-purple-600/20 hover:bg-purple-600 text-purple-300 hover:text-white transition"
                              title="مشاهده جزئیات در CRM"
                            >
                              <Layers className="w-4 h-4" />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: SOURCES */}
      {activeTab === "sources" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-white">پیکربندی و نظارت بر منابع پایش سراسری</h3>
            <button
              onClick={() => fetchSources()}
              className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded-xl border border-slate-700 transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              تازه‌سازی وضعیت
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sources.map((src) => (
              <div key={src.id} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="text-base font-bold text-white">{src.sourceName}</h4>
                    <span className="text-xs font-mono text-purple-400 mt-0.5 block">{src.sourceKey}</span>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                    src.healthStatus === "HEALTHY"
                      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                      : "bg-red-500/10 text-red-400 border-red-500/30"
                  }`}>
                    {src.healthStatus}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-slate-400">
                  <div>
                    <span className="text-slate-500 block">دسته منبع:</span>
                    <span className="text-white font-medium">{src.category}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">روش دسترسی:</span>
                    <span className="text-white font-medium">{src.accessMethod}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">تناوب بررسی:</span>
                    <span className="text-white font-medium">هر {Math.round(src.pollIntervalSeconds / 60)} دقیقه</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">تعداد بررسی‌ها:</span>
                    <span className="text-white font-medium">{src._count?.checkRuns ?? 0} بار</span>
                  </div>
                </div>

                {src.lastErrorMessage && (
                  <div className="p-2.5 rounded-xl bg-red-950/30 border border-red-500/20 text-xs text-red-400">
                    آخرین خطا: {src.lastErrorMessage}
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                  <button
                    onClick={() => handleToggleSource(src.sourceKey, src.enabled)}
                    className={`text-xs px-3 py-1.5 rounded-xl font-medium transition ${
                      src.enabled
                        ? "bg-emerald-600/20 text-emerald-300 hover:bg-emerald-600/30"
                        : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                    }`}
                  >
                    {src.enabled ? "منبع فعال است" : "منبع غیرفعال است"}
                  </button>

                  <button
                    onClick={() => handleCheckSource(src.sourceKey)}
                    disabled={checkingSource === src.sourceKey}
                    className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl transition disabled:opacity-50"
                  >
                    {checkingSource === src.sourceKey ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                    بررسی فوری
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: DAILY REPORTS */}
      {activeTab === "reports" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-white">گزارش‌های روزانه ۱۸:۰۰ به وقت تهران</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                فایل‌های CSV استاندارد با هدرهای کامل فارسی، سازگار با مایکروسافت اکسل و کدگذاری UTF-8 BOM
              </p>
            </div>
            <button
              onClick={() => handleGenerateReport(true)}
              disabled={generatingReport}
              className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium rounded-xl transition"
            >
              {generatingReport ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              تولید مجدد گزارش امروز
            </button>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
            {loadingReports ? (
              <div className="p-12 text-center text-slate-400">
                <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-purple-400" />
                در حال بارگذاری لیست گزارش‌ها...
              </div>
            ) : reports.length === 0 ? (
              <div className="p-12 text-center text-slate-400">
                هنوز گزارشی برای نمایش ثبت نشده است. روی «تولید مجدد گزارش امروز» کلیک کنید.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right text-sm">
                  <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800 text-xs">
                    <tr>
                      <th className="p-4">تاریخ گزارش</th>
                      <th className="p-4">تعداد فرصت‌ها</th>
                      <th className="p-4">اولویت بالا</th>
                      <th className="p-4">نسخه</th>
                      <th className="p-4">ارسال نوتیفیکیشن</th>
                      <th className="p-4">دانلود فایل CSV</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {reports.map((rep) => (
                      <tr key={rep.id} className="hover:bg-slate-800/30 transition">
                        <td className="p-4 font-mono font-bold text-white flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-purple-400" />
                          {rep.reportDate}
                        </td>
                        <td className="p-4 text-slate-300 font-bold">{rep.recordCount} رکورد</td>
                        <td className="p-4 text-emerald-400 font-bold">{rep.highPriorityCount}</td>
                        <td className="p-4 text-xs font-mono text-slate-400">v{rep.version}</td>
                        <td className="p-4">
                          <span className={`px-2 py-0.5 rounded text-xs ${
                            rep.notificationSent
                              ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                              : "bg-slate-800 text-slate-400"
                          }`}>
                            {rep.notificationSent ? "ارسال شد" : "ارسال نشده"}
                          </span>
                        </td>
                        <td className="p-4">
                          <a
                            href={`/api/projects/reports/${rep.id}/download`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-medium transition"
                          >
                            <Download className="w-3.5 h-3.5" />
                            دانلود CSV
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: MANUAL CAMPAIGN CREATION */}
      {activeTab === "campaign" && (
        <form onSubmit={handleCampaignSubmit} className="space-y-6">
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <h3 className="text-base font-bold text-white">مشخصات کمپین جستجوی دستی</h3>

            {campaignError && (
              <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/30 text-sm text-red-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {campaignError}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">نام کمپین</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: جستجوی پروژه‌های وب و فرانت‌اند"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white text-sm focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-2">انتخاب پشته‌های فناوری</label>
              <div className="flex flex-wrap gap-2">
                {SKILL_TAGS.map((skill) => {
                  const isSelected = selectedSkills.includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => {
                        if (isSelected) setSelectedSkills(selectedSkills.filter((s) => s !== skill));
                        else setSelectedSkills([...selectedSkills, skill]);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium transition ${
                        isSelected
                          ? "bg-purple-600 text-white shadow-md shadow-purple-600/20"
                          : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                      }`}
                    >
                      {skill}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={campaignLoading}
              className="w-full py-3 bg-purple-600 hover:bg-purple-500 text-white font-medium rounded-xl transition flex items-center justify-center gap-2"
            >
              {campaignLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              شروع جستجوی فوری در منابع
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
