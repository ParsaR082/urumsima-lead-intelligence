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
} from "lucide-react";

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
  const [message, setMessage] = useState<string | null>(null);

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

  function copyDraftToClipboard(text: string) {
    navigator.clipboard.writeText(text);
    setCopiedDraft(true);
    setTimeout(() => setCopiedDraft(false), 2000);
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
          <span className="text-slate-300 font-medium">{opp.title}</span>
        </div>

        {message && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{message}</span>
          </div>
        )}
      </div>

      {/* Main Header Card */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-3">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                  isBiz
                    ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                    : "bg-purple-500/10 text-purple-400 border border-purple-500/20"
                }`}
              >
                {isBiz ? <Building2 className="w-3.5 h-3.5" /> : <FolderGit2 className="w-3.5 h-3.5" />}
                {isBiz ? "کسب‌وکار نیازمند وب‌سایت" : "پروژه نرم‌افزاری / مناقصه"}
              </span>

              <span className="text-xs text-slate-400">
                {opp.city}، {opp.countryName}
              </span>
            </div>

            <h1 className="text-2xl font-bold text-white leading-tight">
              {opp.title}
            </h1>
          </div>

          {/* Quick Score Badge & Actions */}
          <div className="flex items-center gap-3">
            <div className="text-left bg-slate-950 p-3 rounded-xl border border-slate-800 min-w-[120px]">
              <span className="text-[10px] text-slate-400 block">
                {isBiz ? "امتیاز پتانسیل کسب‌وکار" : "امتیاز تناسب پروژه"}
              </span>
              <span className="text-2xl font-bold text-white font-mono">
                {score !== null ? `${score}%` : "ارزیابی نشده"}
              </span>
            </div>

            <button
              onClick={handleRunAiAnalysis}
              disabled={analyzingAi}
              className="flex items-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white text-xs font-semibold transition shadow-lg shadow-purple-600/20 disabled:opacity-50"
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
          <div className="flex items-center gap-3">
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

          <div className="flex items-center gap-4 text-slate-500">
            <span>ثبت اولیه: {new Date(opp.createdAt).toLocaleDateString("fa-IR")}</span>
            <span>آخرین مشاهده: {new Date(opp.lastSeenAt).toLocaleDateString("fa-IR")}</span>
          </div>
        </div>
      </div>

      {/* Main 2-Column Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Details & Technical Metrics (2 Cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Identity & Channels */}
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-400" />
              اطلاعات هویتی و کانال‌های ارتباطی استخراج‌شده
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
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div>
                    <span className="text-slate-500 block">نام کارفرما:</span>
                    <span className="text-white font-medium mt-1 block">
                      {prj?.clientDisplayName || "نامشخص / محرمانه"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">موقعیت جغرافیایی:</span>
                    <span className="text-white mt-1 block">
                      {prj?.clientLocation || "جهانی / ریموت"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">بودجه اعلامی:</span>
                    <span className="text-emerald-400 font-mono font-semibold mt-1 block">
                      {prj?.budgetMin ? `${prj.budgetMin} ${prj.currency || "EUR"}` : "بودجه بر اساس پروپوزال"}
                    </span>
                  </div>
                </div>

                <div>
                  <span className="text-slate-500 block mb-1.5">مهارت‌ها و نیازمندی‌های کلیدی:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {Array.isArray(prj?.requiredSkills) && (prj.requiredSkills as string[]).map((s) => (
                      <span key={s} className="px-2.5 py-1 rounded-lg bg-slate-800 text-purple-300 font-mono text-xs border border-purple-500/20">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                {prj?.fullDescription && (
                  <div>
                    <span className="text-slate-500 block mb-1">شرح جزئیات پروژه / مناقصه:</span>
                    <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 leading-relaxed max-h-60 overflow-y-auto whitespace-pre-wrap">
                      {prj.fullDescription}
                    </div>
                  </div>
                )}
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
              منابع داده و اصالت سوابق (Source Provenance)
            </h2>
            <div className="divide-y divide-slate-800/80 text-xs">
              {opp.sources?.map((rec: any) => (
                <div key={rec.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <span className="font-semibold text-white">
                      {rec.sourceRegistry?.displayName || rec.sourceRegistryId}
                    </span>
                    <span className="text-slate-500 text-[11px] block mt-0.5">
                      شناسه خارجی منبع: {rec.externalId} • متد: {rec.retrievalMethod}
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
                  <span className="text-slate-500 block mb-1">خلاصه وضعیت:</span>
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

          {/* Outreach / Proposal Draft */}
          {latestDraft && (
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-emerald-400" />
                  {isBiz ? "پیش‌نویس مکاتبه مشاوره‌ای" : "پیش‌نویس پروپوزال فنی"}
                </h2>

                <button
                  onClick={() => copyDraftToClipboard(latestDraft.body)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition border border-slate-700"
                >
                  {copiedDraft ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedDraft ? "کپی شد" : "کپی متن"}</span>
                </button>
              </div>

              {latestDraft.subject && (
                <div>
                  <span className="text-slate-500 text-[11px] block">موضوع:</span>
                  <span className="text-white font-medium text-xs mt-0.5 block">
                    {latestDraft.subject}
                  </span>
                </div>
              )}

              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 text-xs leading-relaxed whitespace-pre-wrap max-h-80 overflow-y-auto">
                {latestDraft.body}
              </div>

              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[11px]">
                توجه: این متن به عنوان پیش‌نویس است. ارسال خودکار غیرفعال بوده و بازبینی انسانی پیش از ارسال الزامی است.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
