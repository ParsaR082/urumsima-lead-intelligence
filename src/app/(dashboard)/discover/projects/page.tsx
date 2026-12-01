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
  Mail,
  Phone,
  Globe,
  Lock,
  CheckCircle2,
  MessageSquare,
  QrCode,
  X,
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
  const [oppStatus, setOppStatus] = useState("QUALIFIED");
  const [directContactOnly, setDirectContactOnly] = useState(false);
  const [loadingOpps, setLoadingOpps] = useState(false);

  // Sources state
  const [sources, setSources] = useState<any[]>([]);
  const [checkingSource, setCheckingSource] = useState<string | null>(null);

  // Reports state
  const [reports, setReports] = useState<any[]>([]);
  const [loadingReports, setLoadingReports] = useState(false);
  const [generatingReport, setGeneratingReport] = useState(false);

  // WhatsApp connection state & modal
  const [showWaModal, setShowWaModal] = useState(false);
  const [waState, setWaState] = useState<{
    isConnected: boolean;
    status: string;
    userPhone: string | null;
    qrDataUrl: string | null;
    lastConnectedAt: string | null;
    lastError?: string | null;
  }>({
    isConnected: false,
    status: "DISCONNECTED",
    userPhone: null,
    qrDataUrl: null,
    lastConnectedAt: null,
    lastError: null,
  });
  const [waLoading, setWaLoading] = useState(false);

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
  const [campaignSuccess, setCampaignSuccess] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdatedTime, setLastUpdatedTime] = useState<string>("");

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
        limit: "25",
      });
      if (directContactOnly) {
        params.set("directContactOnly", "true");
      }
      const res = await fetch(`/api/projects/opportunities?${params.toString()}`);
      const json = await res.json();
      setOpportunities(json.data || []);
      setTotalOpps(json.meta?.total || 0);
    } catch {
      // ignore
    } finally {
      setLoadingOpps(false);
    }
  }, [oppSearch, oppCountry, oppStatus, directContactOnly]);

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

  // 5. Fetch WhatsApp Status
  const fetchWhatsAppStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/whatsapp/status");
      const data = await res.json();
      if (data.success) {
        setWaState({
          isConnected: !!data.isConnected,
          status: data.status,
          userPhone: data.userPhone,
          qrDataUrl: data.qrDataUrl,
          lastConnectedAt: data.lastConnectedAt,
          lastError: data.lastError || null,
        });
      }
    } catch {}
  }, []);

  // Auto-refresh overview every 4 seconds for 100% real-time live statistics
  useEffect(() => {
    fetchOverview();
    fetchWhatsAppStatus();
    setLastUpdatedTime(new Date().toLocaleTimeString("fa-IR"));

    const interval = setInterval(() => {
      fetchOverview();
      setLastUpdatedTime(new Date().toLocaleTimeString("fa-IR"));
    }, 4000);

    return () => clearInterval(interval);
  }, [fetchOverview, fetchWhatsAppStatus]);

  useEffect(() => {
    if (!showWaModal) return;
    fetchWhatsAppStatus();
    const interval = setInterval(fetchWhatsAppStatus, 2500);
    return () => clearInterval(interval);
  }, [showWaModal, fetchWhatsAppStatus]);

  useEffect(() => {
    if (activeTab === "opportunities") {
      fetchOpportunities();
      const interval = setInterval(fetchOpportunities, 6000);
      return () => clearInterval(interval);
    }
    if (activeTab === "sources") {
      fetchSources();
      const interval = setInterval(fetchSources, 10000);
      return () => clearInterval(interval);
    }
    if (activeTab === "reports") {
      fetchReports();
    }
  }, [activeTab, fetchOpportunities, fetchSources, fetchReports]);

  // Manual instant refresh
  async function handleManualRefresh() {
    setIsRefreshing(true);
    await Promise.all([
      fetchOverview(),
      fetchWhatsAppStatus(),
      activeTab === "opportunities" ? fetchOpportunities() : Promise.resolve(),
      activeTab === "sources" ? fetchSources() : Promise.resolve(),
      activeTab === "reports" ? fetchReports() : Promise.resolve(),
    ]);
    setLastUpdatedTime(new Date().toLocaleTimeString("fa-IR"));
    setTimeout(() => setIsRefreshing(false), 400);
  }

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
    setCampaignSuccess(null);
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

      setCampaignSuccess(`کمپین «${campaignName}» با موفقیت ثبت شد و به صف اجرای پس‌زمینه اضافه گردید. نتایج به صورت خودکار در تب «فرصت‌های کشف‌شده» قرار می‌گیرند.`);
      setName("");
      setCustomKeyword("");
      setBudgetMin("");
      setBudgetMax("");
      fetchOverview();
      fetchOpportunities();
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

        <div className="flex flex-wrap items-center gap-3">
          {/* Live Polling Badge with Instant Refresh Button */}
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs shadow-inner">
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <span className="text-emerald-400 font-bold">آمار زنده (Live)</span>
            {lastUpdatedTime && (
              <span className="text-slate-500 text-[11px] font-mono border-r border-slate-800 pr-2">
                {lastUpdatedTime}
              </span>
            )}
            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={isRefreshing}
              title="به‌روزرسانی آنی آمار و فرصت‌ها"
              className="p-1 hover:text-white text-slate-400 rounded-lg hover:bg-slate-800 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-purple-400" : ""}`} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setShowWaModal(true);
              fetchWhatsAppStatus();
            }}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl border transition ${
              waState.isConnected
                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20"
                : "bg-purple-600 hover:bg-purple-500 text-white border-purple-500 shadow-sm shadow-purple-600/30"
            }`}
          >
            {waState.isConnected ? (
              <>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <MessageSquare className="w-4 h-4 text-emerald-400" />
                <span>واتساپ متصل است {waState.userPhone ? `(+${waState.userPhone})` : ""}</span>
              </>
            ) : (
              <>
                <QrCode className="w-4 h-4" />
                <span>اتصال واتساپ (QR Code)</span>
              </>
            )}
          </button>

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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* Card 1: Discovered Today */}
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400 font-medium">کشف‌شده امروز</span>
                <span className="p-2 rounded-lg bg-blue-500/10 text-blue-400">
                  <Briefcase className="w-4 h-4" />
                </span>
              </div>
              <div className="text-3xl font-bold text-white mt-3">
                {overview?.newOpportunitiesToday ?? 0}
              </div>
              <div className="text-xs text-slate-500 mt-2 flex items-center justify-between">
                <span>پنجره امروز تهران</span>
                <span className="text-slate-400 font-mono">کل: {overview?.totalProjectOpportunities ?? 0}</span>
              </div>
            </div>

            {/* Card 2: Direct Contact */}
            <div className="p-5 rounded-2xl bg-slate-900 border border-emerald-500/30 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs text-emerald-400 font-medium">تماس مستقیم (بدون واسطه)</span>
                <span className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
                  <Mail className="w-4 h-4" />
                </span>
              </div>
              <div className="text-3xl font-bold text-emerald-400 mt-3">
                {overview?.directContactToday ?? 0}
              </div>
              <div className="text-xs text-slate-500 mt-2 flex items-center justify-between">
                <span>تلفن، ایمیل، واتساپ</span>
                <span className="text-emerald-400/80 font-mono">کل: {overview?.directContactTotal ?? 0}</span>
              </div>
            </div>

            {/* Card 3: High Priority / Qualified */}
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400 font-medium">اولویت بالا (۷۰+)</span>
                <span className="p-2 rounded-lg bg-purple-500/10 text-purple-400">
                  <Sparkles className="w-4 h-4" />
                </span>
              </div>
              <div className="text-3xl font-bold text-purple-400 mt-3">
                {overview?.highPriorityToday ?? 0}
              </div>
              <div className="text-xs text-slate-500 mt-2 flex items-center justify-between">
                <span>واجد شرایط و بودجه‌دار</span>
                <span className="text-purple-400/80 font-mono">کل: {overview?.highPriorityTotal ?? 0}</span>
              </div>
            </div>

            {/* Card 4: Active Monitoring Sources */}
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400 font-medium">منابع پایش فعال</span>
                <span className="p-2 rounded-lg bg-purple-500/10 text-purple-400">
                  <Radio className="w-4 h-4" />
                </span>
              </div>
              <div className="text-3xl font-bold text-white mt-3">
                {overview?.activeSources ?? 0} <span className="text-sm font-normal text-slate-500">/ {overview?.totalSources ?? 0}</span>
              </div>
              <div className="text-xs text-slate-500 mt-2 flex items-center justify-between">
                <span>{overview?.failedSources ? `${overview.failedSources} منبع خطا` : "همه منابع عملیاتی"}</span>
                <span className="text-emerald-400 text-[10px]">VPS Active</span>
              </div>
            </div>

            {/* Card 5: Sent Notifications (WhatsApp & Messenger) */}
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400 font-medium">هشدارهای ارسالی به واتساپ</span>
                <span className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
                  <MessageSquare className="w-4 h-4" />
                </span>
              </div>
              <div className="text-3xl font-bold text-emerald-400 mt-3">
                {overview?.sentNotificationsToday ?? overview?.totalSentNotifications ?? 0}
              </div>
              <div className="text-xs text-slate-500 mt-2 flex items-center justify-between">
                <span>ارسال مستقیم بلادرنگ</span>
                {overview?.pendingNotifications > 0 ? (
                  <span className="text-amber-400 font-mono text-[11px]">{overview.pendingNotifications} در صف</span>
                ) : (
                  <span className="text-slate-400 font-mono text-[11px]">کل: {overview?.totalSentNotifications ?? 0}</span>
                )}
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
              <button
                type="button"
                onClick={() => setDirectContactOnly(!directContactOnly)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                  directContactOnly
                    ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/50 shadow-sm shadow-emerald-500/20"
                    : "bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200"
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${directContactOnly ? "bg-emerald-400 animate-pulse" : "bg-slate-500"}`} />
                <span>فقط تماس مستقیم</span>
                {directContactOnly && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
              </button>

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
                <option value="QUALIFIED">فقط پروژه‌های تجاری واجد شرایط (پیش‌فرض)</option>
                <option value="HIGH_PRIORITY">اولویت بالا (۷۰+)</option>
                <option value="NEEDS_REVIEW">نیازمند بررسی</option>
                <option value="ALL">تمام پروژه‌های فعال</option>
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
                      <th className="p-4">تماس مستقیم (بدون واسطه)</th>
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
                        <td className="p-4 max-w-xs">
                          <span className="font-bold text-white block text-sm">
                            {opp.titleFa || opp.title}
                          </span>
                          <span className="text-xs text-slate-400 font-mono block mt-1 line-clamp-1">
                            {opp.title}
                          </span>
                        </td>
                        <td className="p-4 text-xs">
                          {opp.hasDirectContact ? (
                            <div className="space-y-1">
                              <div className="flex items-center gap-1.5 font-medium text-emerald-300">
                                {opp.primaryContactMethod === "EMAIL" && <Mail className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                                {opp.primaryContactMethod === "WHATSAPP" && <MessageSquare className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                                {opp.primaryContactMethod === "PHONE" && <Phone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                                {opp.primaryContactMethod === "WEBSITE_FORM" && <Globe className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                                {opp.primaryContactMethod !== "EMAIL" && opp.primaryContactMethod !== "WHATSAPP" && opp.primaryContactMethod !== "PHONE" && opp.primaryContactMethod !== "WEBSITE_FORM" && (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                )}
                                <span className="truncate max-w-[190px] font-mono text-[11px] dir-ltr text-left select-all" title={opp.primaryContactValue || ""}>
                                  {opp.primaryContactValue || "تماس مستقیم"}
                                </span>
                              </div>
                              <div className="flex items-center gap-1">
                                <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-sans">
                                  {opp.primaryContactMethod === "EMAIL" ? "ایمیل مستقیم" :
                                   opp.primaryContactMethod === "WHATSAPP" ? "واتساپ مستقیم" :
                                   opp.primaryContactMethod === "PHONE" ? "تلفن مستقیم" :
                                   opp.primaryContactMethod === "WEBSITE_FORM" ? "فرم وب‌سایت" :
                                   opp.primaryContactMethod === "SOCIAL_PROFILE" ? "شبکه اجتماعی" :
                                   opp.primaryContactMethod || "مستقیم"}
                                </span>
                                <span className="text-[10px] text-slate-500">
                                  (عمومی)
                                </span>
                              </div>
                            </div>
                          ) : (
                            <div className="text-slate-500 space-y-0.5">
                              <div className="flex items-center gap-1 text-[11px] text-slate-400">
                                <Lock className="w-3 h-3 text-slate-500 shrink-0" />
                                <span>فاقد تماس مستقیم</span>
                              </div>
                              <div className="text-[10px] text-slate-500">
                                نیازمند پلتفرم واسطه
                              </div>
                            </div>
                          )}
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
        <div className="space-y-6">
          {/* Informative Explanation Banner */}
          <div className="p-6 rounded-2xl bg-gradient-to-r from-purple-950/40 via-slate-900 to-slate-900 border border-purple-500/20 space-y-3">
            <div className="flex items-center gap-2.5 text-purple-400 font-bold text-base">
              <Sparkles className="w-5 h-5 text-purple-400" />
              <span>کمپین دستی چیست و چگونه کار می‌کند؟</span>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed max-w-4xl">
              سیستم پایش خودکار موتور B هم‌اکنون به صورت پیوسته (۲۴ ساعته) تمام منابع، شبکه‌های اجتماعی، فیدهای بین‌المللی و مناقصات را اسکن کرده و به واتساپ شما می‌فرستد. 
              بخش <b className="text-white">کمپین دستی</b> برای مواقعی است که می‌خواهید خارج از روال عادی، یک جستجوی متمرکز بر روی کلیدواژه‌ها یا مهارت‌های خاص (مثلاً فقط پروژه‌های Shopify یا Next.js با بودجه خاص) تعریف و اجرا کنید.
            </p>
            <div className="flex items-center gap-2 text-xs text-slate-400 pt-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>تمام نتایج کشف‌شده از این کمپین، مستقیماً در دیتابیس ثبت شده و در همین صفحه (تب «فرصت‌های کشف‌شده») نمایش داده خواهند شد.</span>
            </div>
          </div>

          {campaignSuccess && (
            <div className="p-5 rounded-2xl bg-emerald-950/30 border border-emerald-500/30 text-emerald-300 space-y-3">
              <div className="flex items-center gap-2 font-bold text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>{campaignSuccess}</span>
              </div>
              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setActiveTab("opportunities")}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold transition flex items-center gap-1.5"
                >
                  <Briefcase className="w-4 h-4" />
                  مشاهده نتایج در تب فرصت‌ها
                </button>
                <Link
                  href="/opportunities?type=PROJECT"
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-medium border border-slate-700 transition flex items-center gap-1.5"
                >
                  <ExternalLink className="w-4 h-4" />
                  مشاهده در نمای یکپارچه فرصت‌ها
                </Link>
              </div>
            </div>
          )}

          <form onSubmit={handleCampaignSubmit} className="space-y-6">
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Layers className="w-5 h-5 text-purple-400" />
                مشخصات کمپین جستجوی دستی
              </h3>

              {campaignError && (
                <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/30 text-sm text-red-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {campaignError}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">کلیدواژه سفارشی (اختیاری)</label>
                  <input
                    type="text"
                    value={customKeyword}
                    onChange={(e) => setCustomKeyword(e.target.value)}
                    placeholder="مثال: CRM, Telegram Bot, Figma, Flutter"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white text-sm focus:outline-none focus:border-purple-500"
                  />
                </div>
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">حداقل بودجه (یورو/دلار - اختیاری)</label>
                  <input
                    type="number"
                    value={budgetMin}
                    onChange={(e) => setBudgetMin(e.target.value === "" ? "" : Number(e.target.value))}
                    placeholder="مثال: 500"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white text-sm focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">حداکثر بودجه (اختیاری)</label>
                  <input
                    type="number"
                    value={budgetMax}
                    onChange={(e) => setBudgetMax(e.target.value === "" ? "" : Number(e.target.value))}
                    placeholder="مثال: 5000"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white text-sm focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={campaignLoading}
                className="w-full py-3 bg-purple-600 hover:bg-purple-500 text-white font-medium rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-purple-600/20"
              >
                {campaignLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                شروع جستجوی فوری در منابع و ثبت نتایج
              </button>
            </div>
          </form>
        </div>
      )}

      {/* WHATSAPP CONNECTION MODAL */}
      {showWaModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-6 relative shadow-2xl">
            <button
              onClick={() => setShowWaModal(false)}
              className="absolute top-5 left-5 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-1">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center mx-auto mb-3">
                <MessageSquare className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">اتصال مستقیم به واتساپ (WhatsApp Web)</h3>
              <p className="text-xs text-slate-400">
                ارسال خودکار فایل‌های روزانه CSV و هشدارهای لحظه‌ای پروژه‌ها به واتساپ شما
              </p>
            </div>

            {waState.isConnected ? (
              <div className="p-6 rounded-2xl bg-emerald-950/20 border border-emerald-500/30 text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div>
                  <h4 className="text-white font-bold text-sm">واتساپ شما متصل است</h4>
                  <p className="text-xs text-emerald-400 font-mono mt-1">
                    شماره متصل: +{waState.userPhone}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">
                    سیستم ۲۴ ساعته پایش هر پروژه جدید را فوراً به این واتساپ ارسال کرده و رأس ساعت ۱۸:۰۰ فایل اکسل را می‌فرستد.
                  </p>
                </div>
                <button
                  onClick={async () => {
                    setWaLoading(true);
                    await fetch("/api/whatsapp/status", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ action: "disconnect" }),
                    });
                    await fetchWhatsAppStatus();
                    setWaLoading(false);
                  }}
                  disabled={waLoading}
                  className="px-4 py-2 bg-red-600/20 hover:bg-red-600/30 text-red-300 text-xs font-semibold rounded-xl border border-red-500/30 transition w-full"
                >
                  {waLoading ? "در حال قطع اتصال..." : "قطع اتصال و خروج از حساب"}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {waState.qrDataUrl ? (
                  <div className="p-4 bg-white rounded-2xl max-w-[240px] mx-auto shadow-inner">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={waState.qrDataUrl}
                      alt="WhatsApp QR Code"
                      className="w-full h-auto aspect-square"
                    />
                  </div>
                ) : (
                  <div className="h-60 flex flex-col items-center justify-center text-slate-400 bg-slate-950/40 rounded-2xl border border-slate-800 px-4 text-center">
                    <Loader2 className="w-8 h-8 animate-spin text-purple-400 mb-2" />
                    <span className="text-xs">در حال بارگذاری بارکد اتصال...</span>
                    {waState.lastError && (
                      <span className="text-[11px] text-amber-400 mt-2 font-mono dir-ltr">
                        {waState.lastError}
                      </span>
                    )}
                  </div>
                )}

                <div className="bg-slate-950/50 p-4 rounded-2xl border border-slate-800 space-y-2 text-xs text-slate-300">
                  <span className="font-bold text-white block">مراحل اسکن:</span>
                  <div className="flex items-start gap-2">
                    <span className="w-5 h-5 rounded-full bg-slate-800 text-purple-400 flex items-center justify-center shrink-0 font-bold text-[10px]">۱</span>
                    <span>واتساپ را در گوشی موبایل خود باز کنید.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="w-5 h-5 rounded-full bg-slate-800 text-purple-400 flex items-center justify-center shrink-0 font-bold text-[10px]">۲</span>
                    <span>وارد <b className="text-white">تنظیمات (Settings)</b> &gt; <b className="text-white">دستگاه‌های متصل (Linked Devices)</b> شوید.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="w-5 h-5 rounded-full bg-slate-800 text-purple-400 flex items-center justify-center shrink-0 font-bold text-[10px]">۳</span>
                    <span>روی <b className="text-white">Link a Device (اتصال یک دستگاه)</b> زده و بارکد بالا را اسکن کنید.</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    onClick={async () => {
                      setWaLoading(true);
                      await fetch("/api/whatsapp/status", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ action: "reconnect" }),
                      });
                      await fetchWhatsAppStatus();
                      setWaLoading(false);
                    }}
                    disabled={waLoading}
                    className="flex items-center gap-1.5 text-xs text-purple-400 hover:text-purple-300 transition"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${waLoading ? "animate-spin" : ""}`} />
                    تولید مجدد بارکد (Refresh QR)
                  </button>
                  <span className="text-[11px] text-slate-500">خودکار هر ۲.۵ ثانیه بررسی می‌شود</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
