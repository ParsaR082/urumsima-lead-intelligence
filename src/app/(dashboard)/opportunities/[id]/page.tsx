"use client";

import { useState, useEffect, useCallback, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  FolderGit2,
  Globe,
  Phone,
  Mail,
  Instagram,
  MessageCircle,
  ExternalLink,
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  Clock,
  ArrowRight,
  Loader2,
  Copy,
  Check,
  CheckCircle2,
  RefreshCw,
  FileText,
  DollarSign,
  Briefcase,
  History,
  Layers,
  MapPin,
  Calendar,
  User,
  ChevronDown,
  ChevronUp,
  Terminal,
  Code2,
  Tag,
  CheckCircle,
  Share2,
  Radio,
  Gauge,
  Wallet,
  Info,
  Send,
  Bot,
} from "lucide-react";

function getPlatformLabel(sourceKey?: string) {
  if (!sourceKey) return "منبع اختصاصی / وب";
  const s = sourceKey.toLowerCase();
  if (s.includes("reddit")) return "ردیت (Reddit r/forhire & Dev)";
  if (s.includes("hackernews") || s.includes("hn")) return "هکرنیوز (Hacker News Freelance)";
  if (s.includes("upwork")) return "آپ‌ورک (Upwork Global)";
  if (s.includes("remotive")) return "رموتیو (Remotive Tech)";
  if (s.includes("craigslist")) return "کریگزلیست (Craigslist Remote)";
  if (s.includes("ted")) return "سامانه مناقصات اتحادیه اروپا (TED Europe)";
  if (s.includes("freelancer")) return "فریلنسر دات کام (Freelancer.com)";
  if (s.includes("working-nomads")) return "ورکینگ نومدز (Working Nomads)";
  if (s.includes("weworkremotely")) return "وی‌ورک ریموتلی (WeWorkRemotely)";
  if (s.includes("remoteok")) return "ریموت اوکی (RemoteOK)";
  if (s.includes("social-web-radar") || s.includes("social")) return "رادار وب و شبکه‌های اجتماعی (Social Web Radar)";
  return sourceKey;
}

export default function OpportunityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const { id } = use(params);

  const [opp, setOpp] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Action states
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [auditing, setAuditing] = useState(false);
  const [analyzingAi, setAnalyzingAi] = useState(false);
  const [copiedDraft, setCopiedDraft] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedDescription, setCopiedDescription] = useState(false);
  const [showRawMetadata, setShowRawMetadata] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  // ChatGPT AI Outreach states
  const [generatingGpt, setGeneratingGpt] = useState(false);
  const [sendingGpt, setSendingGpt] = useState(false);
  const [gptDraft, setGptDraft] = useState<string | null>(null);
  const [gptLanguage, setGptLanguage] = useState<string | null>(null);

  const fetchOpportunity = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/opportunities/${id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "خطا در دریافت اطلاعات فرصت");
      setOpp(data.opportunity);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchOpportunity();
  }, [fetchOpportunity]);

  async function handleStatusChange(newStatus: string) {
    setUpdatingStatus(true);
    try {
      const res = await fetch(`/api/opportunities/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "خطا در بروزرسانی وضعیت");
      setOpp({ ...opp, status: newStatus });
      setMessage("وضعیت با موفقیت بروزرسانی شد.");
      setTimeout(() => setMessage(null), 3000);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setUpdatingStatus(false);
    }
  }

  async function handlePriorityChange(newPriority: string) {
    try {
      const res = await fetch(`/api/opportunities/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ priority: newPriority }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "خطا در بروزرسانی اولویت");
      setOpp({ ...opp, priority: newPriority });
      setMessage("اولویت با موفقیت بروزرسانی شد.");
      setTimeout(() => setMessage(null), 3000);
    } catch (err: any) {
      alert(err.message);
    }
  }

  async function handleRunAudit() {
    if (!opp?.businessLead?.officialWebsiteUrl) return;
    setAuditing(true);
    try {
      const res = await fetch("/api/audits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          opportunityId: id,
          url: opp.businessLead.officialWebsiteUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "خطا در انجام ممیزی وب‌سایت");
      await fetchOpportunity();
      setMessage("ممیزی وب‌سایت با موفقیت انجام و ذخیره شد.");
      setTimeout(() => setMessage(null), 3000);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setAuditing(false);
    }
  }

  async function handleRunAiAnalysis() {
    setAnalyzingAi(true);
    try {
      const res = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          opportunityId: id,
          forceReanalyze: true,
          language: "fa",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || data.error || "خطا در اجرای تحلیل هوش مصنوعی");
      await fetchOpportunity();
      setMessage("تحلیل هوشمند و پیش‌نویس با موفقیت تولید و ذخیره شد.");
      setTimeout(() => setMessage(null), 3000);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setAnalyzingAi(false);
    }
  }

  async function handleGenerateGptOutreach() {
    setGeneratingGpt(true);
    try {
      const res = await fetch("/api/ai-outreach/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ opportunityId: id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "خطا در تولید پیام با ChatGPT");
      setGptDraft(data.draft.body);
      setGptLanguage(data.draft.targetLanguageName);
      setMessage(`پیام هوشمند به زبان ${data.draft.targetLanguageName} توسط ChatGPT با موفقیت آماده شد.`);
      setTimeout(() => setMessage(null), 4000);
      await fetchOpportunity();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setGeneratingGpt(false);
    }
  }

  async function handleSendGptOutreach() {
    const textToSend = gptDraft || opp?.outreachDrafts?.[0]?.body;
    if (!textToSend) {
      alert("ابتدا متن پیام را با ChatGPT تولید نمایید.");
      return;
    }

    if (!confirm("آیا از ارسال این پیام اولیه به کارفرما اطمینان دارید؟")) {
      return;
    }

    setSendingGpt(true);
    try {
      const res = await fetch("/api/ai-outreach/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          opportunityId: id,
          customMessage: textToSend,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "خطا در ارسال پیام");
      setMessage(`پیام با موفقیت به واتساپ کارفرما (+${data.data?.recipientPhone}) ارسال شد.`);
      setTimeout(() => setMessage(null), 5000);
      await fetchOpportunity();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSendingGpt(false);
    }
  }

  function copyDraftToClipboard(text: string) {
    navigator.clipboard.writeText(text);
    setCopiedDraft(true);
    setTimeout(() => setCopiedDraft(false), 2000);
  }

  function copyLinkToClipboard(url: string) {
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  }

  function copyDescriptionToClipboard(desc: string) {
    navigator.clipboard.writeText(desc);
    setCopiedDescription(true);
    setTimeout(() => setCopiedDescription(false), 2000);
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
        <span className="text-xs text-slate-400">در حال بارگذاری پرونده فرصت...</span>
      </div>
    );
  }

  if (error || !opp) {
    return (
      <div className="p-8 max-w-4xl mx-auto text-center space-y-4">
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
          {error || "فرصت یافت نشد"}
        </div>
        <Link href="/opportunities" className="text-xs text-blue-400 hover:underline">
          بازگشت به فهرست فرصت‌ها
        </Link>
      </div>
    );
  }

  const isBiz = opp.type === "BUSINESS_LEAD" || opp.type === "BUSINESS";
  const bLead = opp.businessLead;
  const prj = opp.projectListing;
  const latestAudit = opp.audits?.[0];
  const latestDraft = opp.outreachDrafts?.[0];
  const score = opp.scoreOverall;

  const discoveredListing = opp.discoveredListings?.[0];
  const sourceRecord = opp.sources?.[0];

  const primaryExternalUrl =
    prj?.originalUrl ||
    prj?.canonicalUrl ||
    discoveredListing?.originalUrl ||
    discoveredListing?.canonicalUrl ||
    sourceRecord?.originalUrl ||
    null;

  const effectivePlatformKey =
    prj?.sourcePlatform ||
    discoveredListing?.sourceKey ||
    sourceRecord?.sourceRegistryId ||
    "web";

  const fullDescriptionText =
    prj?.fullDescription ||
    discoveredListing?.originalDescription ||
    opp.summary ||
    "توضیحات تکمیلی برای این آگهی ثبت نشده است.";

  const skillsList = Array.isArray(prj?.requiredSkills)
    ? (prj.requiredSkills as string[])
    : [];

  const technologiesList = Array.isArray(prj?.technologies)
    ? (prj.technologies as string[])
    : [];

  const rawMetadata = discoveredListing?.rawMetadata || {};
  const clientRaw = discoveredListing?.clientRaw || {};

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* Top Breadcrumb & Status notification */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Link href="/opportunities" className="hover:text-white transition flex items-center gap-1">
            <ArrowRight className="w-3.5 h-3.5" />
            <span>فرصت‌های یکپارچه</span>
          </Link>
          <span>/</span>
          <span className="text-slate-300 font-medium truncate max-w-md">{opp.title}</span>
        </div>

        {message && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{message}</span>
          </div>
        )}
      </div>

      {/* Main Header Card */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-5">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-2.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                  isBiz
                    ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                    : "bg-purple-500/10 text-purple-400 border border-purple-500/20"
                }`}
              >
                {isBiz ? <Building2 className="w-3.5 h-3.5" /> : <FolderGit2 className="w-3.5 h-3.5" />}
                {isBiz ? "کسب‌وکار نیازمند وب‌سایت" : "پروژه نرم‌افزاری / مناقصه جهانی"}
              </span>

              {/* Source Badge */}
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-slate-800 text-slate-300 border border-slate-700">
                <Radio className="w-3 h-3 text-cyan-400" />
                <span>منبع: {getPlatformLabel(effectivePlatformKey)}</span>
              </span>

              {opp.hasDirectContact ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <CheckCircle className="w-3 h-3" />
                  <span>دارای تماس مستقیم</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-800/80 text-slate-400 border border-slate-800">
                  <span>تماس از طریق پلتفرم مرجع</span>
                </span>
              )}

              <span className="text-xs text-slate-400 flex items-center gap-1">
                <MapPin className="w-3 h-3 text-slate-500" />
                {opp.city ? `${opp.city}، ` : ""}{opp.countryName || "بین‌المللی / ریموت"}
              </span>

              <span className="text-xs text-blue-400 flex items-center gap-1.5 bg-slate-950 px-2.5 py-1 rounded-full border border-slate-800" title="تاریخ و ساعت کشف توسط موتور هوشمند">
                <Clock className="w-3.5 h-3.5 text-blue-400" />
                <span>
                  کشف: {new Date(opp.createdAt).toLocaleDateString("fa-IR", { year: "numeric", month: "short", day: "numeric" })} - {new Date(opp.createdAt).toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" })}
                </span>
              </span>
            </div>

            <h1 className="text-xl md:text-2xl font-bold text-white leading-tight">
              {opp.title}
            </h1>

            {opp.titleFa && opp.titleFa !== opp.title && (
              <p className="text-sm text-slate-300 bg-slate-950/60 px-3 py-1.5 rounded-lg border border-slate-800/80 inline-block">
                ترجمه عنوان: {opp.titleFa}
              </p>
            )}
          </div>

          {/* Quick Score Badge & Actions */}
          <div className="flex items-center gap-3 self-end md:self-start">
            <div className="text-left bg-slate-950 p-3.5 rounded-xl border border-slate-800 min-w-[130px]">
              <span className="text-[10px] text-slate-400 block font-medium">
                {isBiz ? "امتیاز پتانسیل پروژه" : "امتیاز تناسب پروژه (Score)"}
              </span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-2xl font-bold text-white font-mono">
                  {score !== null ? `${score}` : "—"}
                </span>
                <span className="text-xs text-slate-500">/100</span>
              </div>
            </div>

            <button
              onClick={handleRunAiAnalysis}
              disabled={analyzingAi}
              className="flex items-center gap-2 px-4 py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white text-xs font-semibold transition shadow-lg shadow-purple-600/20 disabled:opacity-50"
            >
              {analyzingAi ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>تحلیل هوشمند...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>{latestDraft ? "تحلیل مجدد Gemini" : "تحلیل هوشمند و پیش‌نویس"}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Status, Priority & Meta Toolbar */}
        <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-slate-400">وضعیت پرونده:</span>
              <select
                value={opp.status}
                disabled={updatingStatus}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-white text-xs focus:outline-none focus:border-blue-500"
              >
                <option value="NEW">جدید (New)</option>
                <option value="QUALIFIED">تایید صلاحیت‌شده (Qualified)</option>
                <option value="AUDITED">ممیزی‌شده (Audited)</option>
                <option value="CONTACTED">تماس گرفته‌شده (Contacted)</option>
                <option value="IN_PROGRESS">در حال مذاکره (In Progress)</option>
                <option value="PROPOSAL_SENT">پروپوزال ارسال‌شده (Proposal Sent)</option>
                <option value="WON">موفق / قرارداد (Won)</option>
                <option value="LOST">ناموفق (Lost)</option>
                <option value="ARCHIVED">بایگانی شده (Archived)</option>
                <option value="DISQUALIFIED">رد صلاحیت (Disqualified)</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-slate-400">اولویت:</span>
              <select
                value={opp.priority}
                onChange={(e) => handlePriorityChange(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-white text-xs focus:outline-none focus:border-blue-500"
              >
                <option value="HIGH">اولویت بالا (High)</option>
                <option value="MEDIUM">اولویت متوسط (Medium)</option>
                <option value="LOW">اولویت پایین (Low)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-slate-400">
            {prj?.postedDate && (
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-500" />
                <span>تاریخ انتشار در منبع: {new Date(prj.postedDate).toLocaleDateString("fa-IR")}</span>
              </span>
            )}
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              <span>ثبت در سیستم: {new Date(opp.createdAt).toLocaleDateString("fa-IR")}</span>
            </span>
            <span>آخرین مشاهده: {new Date(opp.lastSeenAt).toLocaleDateString("fa-IR")}</span>
          </div>
        </div>
      </div>

      {/* Main 2-Column Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Details & Technical Metrics (2 Cols) */}
        <div className="lg:col-span-2 space-y-6">

          {/* Source & Direct Link Box (Prominent for Project Listings) */}
          {!isBiz && (
            <div className="p-6 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-cyan-500/20 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Globe className="w-4 h-4 text-cyan-400" />
                  منبع کشف و لینک مستقیم آگهی مرجع
                </h2>

                <span className="px-2.5 py-1 rounded-md bg-cyan-500/10 text-cyan-400 font-mono text-[11px] border border-cyan-500/20">
                  {effectivePlatformKey}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-slate-400 block mb-1">پلتفرم منبع شناسایی:</span>
                  <span className="text-white font-medium text-sm block">
                    {getPlatformLabel(effectivePlatformKey)}
                  </span>
                </div>

                <div>
                  <span className="text-slate-400 block mb-1">شناسه خارجی آگهی (External ID):</span>
                  <span className="text-slate-300 font-mono text-xs block">
                    {prj?.externalListingId || discoveredListing?.externalId || "—"}
                  </span>
                </div>
              </div>

              {primaryExternalUrl ? (
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <span className="text-slate-400 text-xs block">آدرس مستقیم آگهی در سایت مقصد:</span>
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <a
                      href={primaryExternalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-cyan-400 hover:text-cyan-300 hover:underline flex items-center gap-1.5 font-mono text-xs ltr text-right break-all"
                    >
                      <span>{primaryExternalUrl}</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => copyLinkToClipboard(primaryExternalUrl)}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs transition border border-slate-700 shrink-0"
                      >
                        {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedLink ? "کپی شد" : "کپی لینک"}</span>
                      </button>

                      <a
                        href={primaryExternalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-medium transition shadow-md shadow-cyan-600/20 shrink-0"
                      >
                        <span>مشاهده آگهی اصلی</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs">
                  لینک مستقیم برای این آگهی در منبع ثبت نشده است.
                </div>
              )}
            </div>
          )}

          {/* Client & Direct Contact Information */}
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-400" />
              {isBiz ? "اطلاعات هویتی و کانال‌های ارتباطی کسب‌وکار" : "اطلاعات کارفرما و راه‌های ارتباطی"}
            </h2>

            {isBiz ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-slate-500 block">آدرس وب‌سایت رسمی:</span>
                  {bLead?.officialWebsiteUrl ? (
                    <a
                      href={bLead.officialWebsiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-400 hover:underline flex items-center gap-1.5 mt-1 font-mono ltr text-right"
                    >
                      <Globe className="w-3.5 h-3.5" />
                      <span>{bLead.officialWebsiteUrl}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="text-amber-400 mt-1 block">فاقد وب‌سایت ثبت‌شده</span>
                  )}
                </div>

                <div>
                  <span className="text-slate-500 block">حوزه فعالیت و صنف:</span>
                  <span className="text-slate-200 mt-1 block font-medium">
                    {bLead?.industrySector || "عمومی / بازرگانی"}
                  </span>
                </div>

                <div>
                  <span className="text-slate-500 block">شماره تماس مستقیم:</span>
                  {bLead?.phone ? (
                    <span className="text-slate-200 mt-1 block font-mono ltr text-right flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      {bLead.phone}
                    </span>
                  ) : (
                    <span className="text-slate-500 mt-1 block">ثبت نشده</span>
                  )}
                </div>

                <div>
                  <span className="text-slate-500 block">ایمیل سازمانی / رسمی:</span>
                  {bLead?.email ? (
                    <span className="text-slate-200 mt-1 block font-mono ltr text-right flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-blue-400" />
                      {bLead.email}
                    </span>
                  ) : (
                    <span className="text-slate-500 mt-1 block">ثبت نشده</span>
                  )}
                </div>

                <div>
                  <span className="text-slate-500 block">شماره فعال واتساپ:</span>
                  {bLead?.whatsappPhone ? (
                    <span className="text-green-400 mt-1 block font-mono ltr text-right flex items-center gap-1.5">
                      <MessageCircle className="w-3.5 h-3.5 text-green-400" />
                      {bLead.whatsappPhone}
                    </span>
                  ) : (
                    <span className="text-slate-500 mt-1 block">ثبت نشده</span>
                  )}
                </div>

                <div>
                  <span className="text-slate-500 block">صفحه اینستاگرام:</span>
                  {bLead?.instagramUrl ? (
                    <a
                      href={bLead.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-pink-400 hover:underline flex items-center gap-1.5 mt-1 font-mono ltr text-right"
                    >
                      <Instagram className="w-3.5 h-3.5" />
                      <span>{bLead.instagramUrl}</span>
                    </a>
                  ) : (
                    <span className="text-slate-500 mt-1 block">ثبت نشده</span>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                {/* Client Metadata Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-xl bg-slate-950 border border-slate-800">
                  <div>
                    <span className="text-slate-500 block flex items-center gap-1">
                      <User className="w-3 h-3 text-slate-400" />
                      نام کارفرما / منتشرکننده:
                    </span>
                    <span className="text-white font-semibold text-sm mt-1 block">
                      {prj?.clientDisplayName || clientRaw?.author || "کاربر ناشناس / پلتفرم"}
                    </span>
                    {prj?.clientVerified && (
                      <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400 mt-0.5">
                        <CheckCircle className="w-2.5 h-2.5" /> تایید هویت شده در پلتفرم
                      </span>
                    )}
                  </div>

                  <div>
                    <span className="text-slate-500 block flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      موقعیت جغرافیایی کارفرما:
                    </span>
                    <span className="text-white mt-1 block">
                      {prj?.clientLocation || opp.countryName || "جهانی / آنلاین (Remote)"}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-500 block flex items-center gap-1">
                      <Info className="w-3 h-3 text-slate-400" />
                      پروفایل یا امتیاز کارفرما:
                    </span>
                    <div className="mt-1">
                      {prj?.clientRating ? (
                        <span className="text-amber-400 font-mono font-medium">
                          امتیاز: {prj.clientRating} / 5
                        </span>
                      ) : prj?.clientProfileUrl ? (
                        <a
                          href={prj.clientProfileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-400 hover:underline flex items-center gap-1 font-mono"
                        >
                          <span>مشاهده پروفایل</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-slate-500">پروفایل ثبت نشده</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Direct Contacts List (If any) */}
                <div className="space-y-2">
                  <span className="text-slate-400 font-medium block">
                    کانال‌های ارتباطی استخراج‌شده:
                  </span>

                  {Array.isArray(opp.contacts) && opp.contacts.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {opp.contacts.map((c: any) => (
                        <div
                          key={c.id}
                          className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-slate-400 font-mono text-[10px] uppercase px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800">
                              {c.type}
                            </span>
                            <span className="text-white font-mono text-xs">{c.value}</span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {c.type === "EMAIL" && (
                              <a
                                href={`mailto:${c.value}`}
                                className="px-2.5 py-1 rounded bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 text-xs transition"
                              >
                                ایمیل
                              </a>
                            )}
                            {c.type === "PHONE" && (
                              <a
                                href={`tel:${c.value}`}
                                className="px-2.5 py-1 rounded bg-green-500/10 text-green-400 hover:bg-green-500/20 text-xs transition"
                              >
                                تماس
                              </a>
                            )}
                            {c.type === "WHATSAPP" && (
                              <a
                                href={`https://wa.me/${c.value.replace(/[^0-9]/g, "")}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2.5 py-1 rounded bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 text-xs transition"
                              >
                                واتساپ
                              </a>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : opp.primaryContactValue ? (
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-blue-400 font-mono text-xs font-semibold">
                          {opp.primaryContactMethod || "تماس"}:
                        </span>
                        <span className="text-white font-mono text-xs">{opp.primaryContactValue}</span>
                      </div>
                      {opp.primaryContactUrl && (
                        <a
                          href={opp.primaryContactUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-blue-400 hover:underline flex items-center gap-1"
                        >
                          <span>لینک تماس</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 text-slate-400 text-xs flex items-center gap-2">
                      <Info className="w-4 h-4 text-slate-500 shrink-0" />
                      <span>
                        اطلاعات تماس مستقیمی در متن آگهی یافت نشد. ارسال پیشنهاد و ارتباط با کارفرما مستقیماً از طریق لینک صفحه آگهی در منبع اصلی انجام می‌شود.
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Budget & Commercial Terms (For Project Listings) */}
          {!isBiz && (
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                <Wallet className="w-4 h-4 text-emerald-400" />
                بودجه و شرایط مالی پروژه
              </h2>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block mb-0.5">نوع بودجه</span>
                  <span className="text-white font-semibold">
                    {prj?.budgetType === "FIXED"
                      ? "قیمت ثابت (Fixed)"
                      : prj?.budgetType === "HOURLY"
                      ? "ساعتی (Hourly)"
                      : prj?.budgetType === "RANGE"
                      ? "بازه قیمتی (Range)"
                      : "نامشخص / بر اساس پروپوزال"}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block mb-0.5">حداقل بودجه</span>
                  <span className="text-emerald-400 font-mono font-bold text-sm">
                    {prj?.budgetMin ? `${prj.budgetMin.toLocaleString()} ${prj.currency || "USD"}` : "—"}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block mb-0.5">حداکثر بودجه</span>
                  <span className="text-emerald-400 font-mono font-bold text-sm">
                    {prj?.budgetMax ? `${prj.budgetMax.toLocaleString()} ${prj.currency || "USD"}` : "—"}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block mb-0.5">فوریت انجام</span>
                  <span className="text-white font-medium">
                    {prj?.urgency === "HIGH"
                      ? "فوری (High)"
                      : prj?.urgency === "MEDIUM"
                      ? "عادی (Normal)"
                      : "نامشخص"}
                  </span>
                </div>
              </div>

              {discoveredListing?.budgetRaw && (
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                  <span className="text-slate-500 block mb-1">متن خام بودجه در منبع اصلی:</span>
                  <span className="text-slate-200 font-mono">{discoveredListing.budgetRaw}</span>
                </div>
              )}
            </div>
          )}

          {/* Required Skills & Technologies */}
          {!isBiz && (skillsList.length > 0 || technologiesList.length > 0) && (
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                <Code2 className="w-4 h-4 text-purple-400" />
                فناوری‌ها، مهارت‌ها و برچسب‌های پروژه
              </h2>

              {skillsList.length > 0 && (
                <div>
                  <span className="text-slate-400 text-xs block mb-2">مهارت‌های اعلام‌شده کارفرما:</span>
                  <div className="flex flex-wrap gap-2">
                    {skillsList.map((skill: string, idx: number) => (
                      <span
                        key={idx}
                        className="px-3 py-1 rounded-lg bg-purple-500/10 text-purple-300 font-mono text-xs border border-purple-500/20"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {technologiesList.length > 0 && (
                <div className="pt-3 border-t border-slate-800">
                  <span className="text-slate-400 text-xs block mb-2">فناوری‌های شناسایی‌شده:</span>
                  <div className="flex flex-wrap gap-2">
                    {technologiesList.map((tech: string, idx: number) => (
                      <span
                        key={idx}
                        className="px-3 py-1 rounded-lg bg-blue-500/10 text-blue-300 font-mono text-xs border border-blue-500/20"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Full Project Description Section */}
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-400" />
                {isBiz ? "شرح فعالیت و اطلاعات ثبتی" : "متن کامل شرح آگهی / پروژه"}
              </h2>

              <button
                onClick={() => copyDescriptionToClipboard(fullDescriptionText)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition border border-slate-700"
              >
                {copiedDescription ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedDescription ? "کپی شد" : "کپی شرح کامل"}</span>
              </button>
            </div>

            {opp.summaryFa && (
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-300 leading-relaxed">
                <span className="text-slate-500 block mb-1 font-semibold">تحلیل اولیه سیستم (فارسی):</span>
                {opp.summaryFa}
              </div>
            )}

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-xs leading-relaxed whitespace-pre-wrap max-h-96 overflow-y-auto selection:bg-purple-900">
              {fullDescriptionText}
            </div>
          </div>

          {/* Multi-Factor Opportunity Scoring Matrix */}
          {!isBiz && prj && (
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                <Gauge className="w-4 h-4 text-purple-400" />
                ماتریس امتیازدهی و تناسب چندفاکتوره (Scoring Matrix)
              </h2>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block mb-0.5">تناسب مهارت‌ها (Skills Fit)</span>
                  <span className="text-white font-mono font-bold text-sm">
                    {prj.skillsFitScore ?? "—"}/100
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block mb-0.5">تناسب بودجه (Budget Fit)</span>
                  <span className="text-white font-mono font-bold text-sm">
                    {prj.budgetFitScore ?? "—"}/100
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block mb-0.5">اعتبار کارفرما (Credibility)</span>
                  <span className="text-white font-mono font-bold text-sm">
                    {prj.clientCredibilityScore ?? "—"}/100
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block mb-0.5">امکان‌سنجی فنی (Feasibility)</span>
                  <span className="text-white font-mono font-bold text-sm">
                    {prj.feasibilityScore ?? "—"}/100
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block mb-0.5">تازگی و زمان انتشار (Freshness)</span>
                  <span className="text-white font-mono font-bold text-sm">
                    {prj.freshnessScore ?? "—"}/100
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block mb-0.5">دسترسی مستقیم (Direct Contact)</span>
                  <span className="text-white font-mono font-bold text-sm">
                    {prj.directContactScore ?? "—"}/100
                  </span>
                </div>
              </div>

              {opp.scoreExplanation && (
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 leading-relaxed">
                  <span className="text-slate-500 block mb-1">دلیل ارزیابی نهایی موتور سیستم:</span>
                  {opp.scoreExplanation}
                </div>
              )}
            </div>
          )}

          {/* Raw Discovery Metadata & Crawler Log (Collapsible) */}
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                <Terminal className="w-4 h-4 text-slate-400" />
                متادیتای فنی خزش و اصالت رکورد (Raw Discovery Metadata)
              </h2>

              <button
                onClick={() => setShowRawMetadata(!showRawMetadata)}
                className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 transition"
              >
                <span>{showRawMetadata ? "بستن متادیتا" : "مشاهده جزئیات خام"}</span>
                {showRawMetadata ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>

            {showRawMetadata && (
              <div className="space-y-4 pt-2 text-xs">
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] text-slate-300 overflow-x-auto ltr text-left max-h-80">
                  <pre>{JSON.stringify({
                    sourcePlatform: effectivePlatformKey,
                    externalId: prj?.externalListingId || discoveredListing?.externalId,
                    originalUrl: primaryExternalUrl,
                    firstSeenAt: discoveredListing?.firstSeenAt || opp.firstSeenAt,
                    lastSeenAt: discoveredListing?.lastSeenAt || opp.lastSeenAt,
                    validationStatus: discoveredListing?.validationStatus || "VALID",
                    clientRaw: clientRaw,
                    rawMetadata: rawMetadata,
                  }, null, 2)}</pre>
                </div>
              </div>
            )}
          </div>

          {/* Website Audit Section (For Business Leads with Website) */}
          {isBiz && bLead?.officialWebsiteUrl && (
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Globe className="w-4 h-4 text-emerald-400" />
                  گزارش ممیزی فنی و سئوی وب‌سایت (Playwright Audit)
                </h2>

                <button
                  onClick={handleRunAudit}
                  disabled={auditing}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition border border-slate-700 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${auditing ? "animate-spin" : ""}`} />
                  <span>{latestAudit ? "اجرای مجدد ممیزی" : "اجرای ممیزی وب‌سایت"}</span>
                </button>
              </div>

              {latestAudit ? (
                <div className="space-y-4">
                  {/* Scores Grid */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-center">
                      <span className="text-[10px] text-slate-400 block">امتیاز فنی</span>
                      <span className="text-lg font-bold font-mono text-blue-400">
                        {latestAudit.technicalScore}/100
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-center">
                      <span className="text-[10px] text-slate-400 block">امتیاز سئو</span>
                      <span className="text-lg font-bold font-mono text-emerald-400">
                        {latestAudit.seoScore}/100
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-center">
                      <span className="text-[10px] text-slate-400 block">سرعت و پرفورمنس</span>
                      <span className="text-lg font-bold font-mono text-purple-400">
                        {latestAudit.performanceScore || "-"}/100
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-center">
                      <span className="text-[10px] text-slate-400 block">دسترسی‌پذیری</span>
                      <span className="text-lg font-bold font-mono text-amber-400">
                        {latestAudit.accessibilityScore || "-"}/100
                      </span>
                    </div>
                  </div>

                  {/* Findings */}
                  {Array.isArray(latestAudit.findings) && (latestAudit.findings as any[]).length > 0 && (
                    <div>
                      <span className="text-xs font-medium text-slate-300 block mb-2">
                        اشکالات و فرصت‌های بازطراحی شناسایی‌شده ({(latestAudit.findings as any[]).length} مورد):
                      </span>
                      <div className="space-y-2">
                        {(latestAudit.findings as any[]).map((f: any, idx: number) => (
                          <div
                            key={idx}
                            className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-start justify-between gap-3 text-xs"
                          >
                            <div className="space-y-1">
                              <span className="font-semibold text-white block">{f.title}</span>
                              <p className="text-slate-400">{f.explanation}</p>
                              {f.recommendedFix && (
                                <p className="text-blue-400 text-[11px]">راهکار پیشنهادی: {f.recommendedFix}</p>
                              )}
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase ${
                                f.severity === "critical"
                                  ? "bg-red-500/20 text-red-400"
                                  : f.severity === "high"
                                  ? "bg-amber-500/20 text-amber-400"
                                  : "bg-slate-800 text-slate-400"
                              }`}
                            >
                              {f.severity}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-6 rounded-xl bg-slate-950 border border-slate-800 text-center text-slate-500 text-xs">
                  ممیزی فنی هنوز برای این وب‌سایت انجام نشده است. با دکمه بالا بررسی زنده را آغاز کنید.
                </div>
              )}
            </div>
          )}

          {/* Sources Provenance Section */}
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <History className="w-4 h-4 text-slate-400" />
              سوابق ثبت در پایگاه داده (Data Provenance)
            </h2>
            <div className="divide-y divide-slate-800/80 text-xs">
              {opp.sources?.map((rec: any) => (
                <div key={rec.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <span className="font-semibold text-white">
                      {rec.sourceRegistry?.displayName || rec.sourceRegistryId}
                    </span>
                    <span className="text-slate-500 text-[11px] block mt-0.5">
                      شناسه خارجی: {rec.externalId} • روش دریافت: {rec.retrievalMethod}
                    </span>
                  </div>
                  <span className="text-slate-400 font-mono text-[11px]">
                    {new Date(rec.retrievedAt).toLocaleDateString("fa-IR")}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: AI Analysis, Strategic Recommendations & Drafts (1 Col) */}
        <div className="space-y-6">
          {/* AI Strategy & Analysis Card */}
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-400" />
              تحلیل استراتژیک هوش مصنوعی (Gemini)
            </h2>

            {opp.summary ? (
              <div className="space-y-4 text-xs">
                <div>
                  <span className="text-slate-500 block mb-1">خلاصه تحلیل وضعیت:</span>
                  <p className="text-slate-300 leading-relaxed bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                    {opp.summary}
                  </p>
                </div>

                {opp.scoreExplanation && (
                  <div>
                    <span className="text-slate-500 block mb-1.5">ارزیابی و نقاط قوت فرصت:</span>
                    <p className="text-slate-300 leading-relaxed bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                      {opp.scoreExplanation}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-6 rounded-xl bg-slate-950 border border-slate-800 text-center text-slate-500 text-xs">
                تحلیل هوش مصنوعی هنوز اجرا نشده است. با دکمه بالای صفحه آن را تولید کنید.
              </div>
            )}
          </div>

          {/* ChatGPT Intelligent Outreach Hub */}
          <div className="p-6 rounded-2xl bg-gradient-to-b from-slate-900 to-slate-950 border border-indigo-500/30 space-y-5 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                  <Bot className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-white flex items-center gap-2">
                    مکاتبه و ارسال هوشمند با چت‌جی‌پی‌تی (ChatGPT gpt-4o)
                    {gptLanguage && (
                      <span className="text-[11px] font-normal px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                        زبان مقصد: {gptLanguage}
                      </span>
                    )}
                  </h2>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    تولید متن انسانی و ارسال مستقیم به کارفرما بر پایه تحلیل استراتژیک جمینای
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleGenerateGptOutreach}
                  disabled={generatingGpt}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 text-xs font-medium transition border border-indigo-500/40 disabled:opacity-50"
                >
                  {generatingGpt ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-indigo-400" />}
                  <span>{generatingGpt ? "در حال نگارش با ChatGPT..." : "تولید مجدد با ChatGPT"}</span>
                </button>

                {(gptDraft || latestDraft?.body) && (
                  <button
                    onClick={() => copyDraftToClipboard(gptDraft || latestDraft.body)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition border border-slate-700"
                  >
                    {copiedDraft ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedDraft ? "کپی شد" : "کپی"}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Status Indicator */}
            {opp.status === "CONTACTED_MANUALLY" && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>پیام اولیه به کارفرما ارسال شد. سامانه منتظر دریافت پاسخ کارفرما است.</span>
              </div>
            )}
            {opp.status === "REPLIED" && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center gap-2 animate-pulse">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="font-semibold">کارفرما پاسخ داده است! هوش مصنوعی متوقف شده و ادامه گفتگو به عهده شماست.</span>
              </div>
            )}

            {/* Message Body Viewer / Editor */}
            {(gptDraft || latestDraft?.body) ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>پیش‌نویس پیام (قابل ویرایش پیش از ارسال):</span>
                  <span>کانال ارسال: واتساپ مستقیم ({opp.businessLead?.whatsappPhone || opp.businessLead?.phone || opp.primaryContactValue || "واتساپ"})</span>
                </div>
                <textarea
                  value={gptDraft || latestDraft?.body}
                  onChange={(e) => setGptDraft(e.target.value)}
                  rows={7}
                  className="w-full p-4 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-xs leading-relaxed focus:outline-none focus:border-indigo-500 transition resize-y font-sans"
                  placeholder="متن پیام ارسالی..."
                />

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="text-[11px] text-slate-400">
                    💡 نکته: پس از ارسال، سیستم منتظر پاسخ کارفرما می‌ماند و به محض پاسخ، فوراً در واتساپ به شما خبر می‌دهد.
                  </div>

                  <button
                    onClick={handleSendGptOutreach}
                    disabled={sendingGpt}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-lg shadow-emerald-600/20 transition disabled:opacity-50"
                  >
                    {sendingGpt ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    <span>{sendingGpt ? "در حال ارسال به واتساپ کارفرما..." : "تایید و ارسال به واتساپ کارفرما"}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-8 rounded-xl bg-slate-950 border border-slate-800 text-center space-y-3">
                <p className="text-xs text-slate-400">
                  هنوز متنی با هوش مصنوعی برای این فرصت آماده نشده است.
                </p>
                <button
                  onClick={handleGenerateGptOutreach}
                  disabled={generatingGpt}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition"
                >
                  {generatingGpt ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  <span>تولید متن انسانی با ChatGPT (gpt-4o)</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
