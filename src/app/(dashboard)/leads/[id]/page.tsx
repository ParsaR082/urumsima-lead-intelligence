"use client";

import { useState, useEffect, useCallback, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Users,
  Globe,
  Phone,
  Mail,
  MapPin,
  Sparkles,
  ShieldAlert,
  ArrowRight,
  ExternalLink,
  Loader2,
  RefreshCw,
  Copy,
  Check,
  CheckCircle2,
  AlertTriangle,
  History,
  FileText,
  Send,
  Building2,
  MessageCircle,
} from "lucide-react";

export default function LeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();

  const [lead, setLead] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Actions loading states
  const [auditLoading, setAuditLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [outreachLoading, setOutreachLoading] = useState(false);
  const [copiedDraftId, setCopiedDraftId] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchLead = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/leads/${id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "خطا در دریافت سرنخ");
      setLead(data.lead);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchLead();
  }, [fetchLead]);

  async function handleRunAudit() {
    if (!lead?.websiteUrl) return;
    setAuditLoading(true);
    setActionMsg(null);
    try {
      const res = await fetch("/api/audits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId: lead.id, url: lead.websiteUrl }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ممیزی با خطا مواجه شد.");
      setActionMsg({ type: "success", text: "ممیزی وب‌سایت با موفقیت انجام و ذخیره شد." });
      fetchLead();
    } catch (err: any) {
      setActionMsg({ type: "error", text: err.message });
    } finally {
      setAuditLoading(false);
    }
  }

  async function handleRunAiAnalysis() {
    setAiLoading(true);
    setActionMsg(null);
    try {
      const res = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId: lead.id, forceReanalyze: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.error === "GEMINI_NOT_CONFIGURED") {
          throw new Error(data.message);
        }
        throw new Error(data.error || "تحلیل هوش مصنوعی با خطا مواجه شد.");
      }
      setActionMsg({ type: "success", text: "تحلیل هوشمند Gemini با موفقیت ثبت شد." });
      fetchLead();
    } catch (err: any) {
      setActionMsg({ type: "error", text: err.message });
    } finally {
      setAiLoading(false);
    }
  }

  async function handleCreateDraft(channel = "EMAIL", language = "fa") {
    setOutreachLoading(true);
    setActionMsg(null);
    try {
      const res = await fetch("/api/outreach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId: lead.id, channel, language }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "خطا در ایجاد پیش‌نویس");
      setActionMsg({ type: "success", text: "پیش‌نویس پیام جدید آماده شد." });
      fetchLead();
    } catch (err: any) {
      setActionMsg({ type: "error", text: err.message });
    } finally {
      setOutreachLoading(false);
    }
  }

  async function handleToggleDoNotContact() {
    const nextVal = !lead.isDoNotContact;
    try {
      await fetch(`/api/leads/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isDoNotContact: nextVal,
          leadStatus: nextVal ? "DO_NOT_CONTACT" : "NEW",
        }),
      });
      fetchLead();
    } catch (err: any) {
      alert(err.message);
    }
  }

  async function handleStatusChange(newStatus: string) {
    try {
      await fetch(`/api/leads/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadStatus: newStatus }),
      });
      fetchLead();
    } catch (err: any) {
      alert(err.message);
    }
  }

  function copyText(draftId: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopiedDraftId(draftId);
    setTimeout(() => setCopiedDraftId(null), 2500);
  }

  if (loading) {
    return (
      <div className="p-24 text-center text-slate-400 flex flex-col items-center justify-center gap-2">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <span className="text-xs">در حال بارگذاری پرونده سرنخ...</span>
      </div>
    );
  }

  if (error || !lead) {
    return (
      <div className="p-12 text-center bg-white rounded-2xl border border-red-200">
        <AlertTriangle className="w-10 h-10 text-red-500 mx-auto mb-2" />
        <h2 className="text-base font-bold text-slate-900">خطا در بارگذاری</h2>
        <p className="text-xs text-slate-500 mt-1">{error || "سرنخ یافت نشد"}</p>
        <Link href="/leads" className="mt-4 inline-block px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-medium">
          بازگشت به لیست
        </Link>
      </div>
    );
  }

  const latestAudit = lead.audits[0] || null;
  const latestAnalysis = lead.analyses[0] || null;

  return (
    <div className="space-y-6">
      {/* Top Bar with Back Button & Breadcrumbs */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Link href="/leads" className="hover:text-blue-600 flex items-center gap-1">
            <ArrowRight className="w-4 h-4" />
            بازگشت به سرنخ‌ها
          </Link>
          <span>/</span>
          <span className="text-slate-900 font-medium">{lead.name}</span>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleToggleDoNotContact}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors flex items-center gap-1.5 ${
              lead.isDoNotContact
                ? "bg-red-50 text-red-700 border-red-200 hover:bg-red-100"
                : "bg-white text-slate-600 border-slate-200 hover:text-red-600 hover:border-red-200"
            }`}
          >
            <ShieldAlert className="w-4 h-4" />
            <span>{lead.isDoNotContact ? "در لیست عدم تماس (فعال)" : "افزودن به عدم تماس"}</span>
          </button>
        </div>
      </div>

      {actionMsg && (
        <div
          className={`p-4 rounded-xl text-xs font-medium border flex items-center gap-2 ${
            actionMsg.type === "success"
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-red-50 text-red-800 border-red-200"
          }`}
        >
          {actionMsg.type === "success" ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
          <span>{actionMsg.text}</span>
        </div>
      )}

      {/* Hero Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold text-slate-900">{lead.name}</h1>
              <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-medium">
                {lead.city}، {lead.countryName}
              </span>
              <select
                value={lead.leadStatus}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="text-xs px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-semibold focus:outline-none"
              >
                <option value="NEW">وضعیت: جدید</option>
                <option value="QUALIFIED">وضعیت: ارزیابی‌شده</option>
                <option value="HIGH_PRIORITY">وضعیت: اولویت بالا</option>
                <option value="CONTACTED_MANUALLY">وضعیت: پیام ارسال شد</option>
                <option value="DO_NOT_CONTACT">وضعیت: عدم تماس</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
              <span className="flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-slate-400" />
                {lead.industry?.name || "صنعت عمومی"}
              </span>
              {lead.address && (
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-slate-400" />
                  {lead.address}
                </span>
              )}
              {lead.websiteUrl && (
                <a
                  href={lead.websiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 text-blue-600 hover:underline ltr font-mono"
                >
                  <Globe className="w-4 h-4 flex-shrink-0" />
                  {lead.websiteUrl}
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            {/* Score Explanation */}
            {lead.scoreExplanation && (
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-700 leading-relaxed">
                <span className="font-semibold text-slate-900">علت اولویت‌بندی سیستم: </span>
                {lead.scoreExplanation}
              </div>
            )}
          </div>

          {/* Scores Overview Widget */}
          <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-50 border border-slate-100 self-start">
            <div className="text-center">
              <span className="text-3xl font-extrabold text-blue-600 block leading-none">
                {lead.opportunityScore ?? "—"}
              </span>
              <span className="text-[10px] text-slate-500 font-medium block mt-1">امتیاز کل فرصت</span>
            </div>
            <div className="h-10 w-px bg-slate-200" />
            <div className="text-center">
              <span className="text-xl font-bold text-slate-700 block leading-none">
                {lead.websiteQualityScore !== null ? lead.websiteQualityScore : "—"}
              </span>
              <span className="text-[10px] text-slate-500 font-medium block mt-1">کیفیت وب‌سایت</span>
            </div>
            <div className="h-10 w-px bg-slate-200" />
            <div className="text-center">
              <span className="text-xl font-bold text-slate-700 block leading-none">
                {lead.serviceFitScore ?? "—"}
              </span>
              <span className="text-[10px] text-slate-500 font-medium block mt-1">تطابق خدمت</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main 2-column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 cols): Audits, AI Analysis & Outreach */}
        <div className="lg:col-span-2 space-y-6">
          {/* Website Audit Section */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Globe className="w-5 h-5 text-blue-600" />
                <h2 className="font-bold text-base text-slate-900">ممیزی فنی و سئوی وب‌سایت</h2>
              </div>

              {lead.websiteUrl ? (
                <button
                  onClick={handleRunAudit}
                  disabled={auditLoading}
                  className="px-3.5 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${auditLoading ? "animate-spin" : ""}`} />
                  <span>{auditLoading ? "در حال اجرای ممیزی..." : "اجرای ممیزی زنده"}</span>
                </button>
              ) : (
                <span className="text-xs text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200 font-medium">
                  وب‌سایتی ثبت نشده است
                </span>
              )}
            </div>

            {latestAudit ? (
              <div className="space-y-4">
                {/* Score meters */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 bg-slate-50 rounded-xl text-center">
                    <span className="text-xs text-slate-500 block">امتیاز فنی</span>
                    <span className="text-lg font-bold text-slate-900">{latestAudit.technicalScore} / ۱۰۰</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl text-center">
                    <span className="text-xs text-slate-500 block">امتیاز سئو</span>
                    <span className="text-lg font-bold text-slate-900">{latestAudit.seoScore} / ۱۰۰</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl text-center">
                    <span className="text-xs text-slate-500 block">سرعت و پاسخ</span>
                    <span className="text-lg font-bold text-slate-900">
                      {latestAudit.metrics?.responseTimeMs ? `${latestAudit.metrics.responseTimeMs}ms` : "—"}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl text-center">
                    <span className="text-xs text-slate-500 block">پروتکل امن</span>
                    <span className={`text-lg font-bold ${latestAudit.metrics?.hasHttps ? "text-emerald-600" : "text-red-500"}`}>
                      {latestAudit.metrics?.hasHttps ? "HTTPS" : "HTTP"}
                    </span>
                  </div>
                </div>

                {/* Audit Findings */}
                <div>
                  <h3 className="text-xs font-bold text-slate-900 mb-2">ایرادات و یافته‌های استخراج‌شده:</h3>
                  <div className="space-y-2">
                    {((latestAudit.findings as any[]) || []).map((finding, idx) => (
                      <div
                        key={idx}
                        className={`p-3 rounded-xl border text-xs ${
                          finding.severity === "critical"
                            ? "bg-red-50/60 border-red-200 text-red-900"
                            : finding.severity === "high"
                            ? "bg-amber-50/60 border-amber-200 text-amber-900"
                            : "bg-slate-50 border-slate-200 text-slate-800"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-bold">{finding.title}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded font-mono uppercase bg-white/70">
                            {finding.severity}
                          </span>
                        </div>
                        <p className="leading-relaxed text-slate-700">{finding.explanation}</p>
                        {finding.recommendedFix && (
                          <p className="mt-1.5 text-[11px] text-blue-700 font-medium">
                            راهکار پیشنهادی اوروم‌سیما: {finding.recommendedFix}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-8 text-center text-slate-400 text-xs">
                هنوز ممیزی برای این دامنه انجام نشده است. با کلیک بر روی دکمه ممیزی زنده، عملکرد و ساختار آن را بررسی کنید.
              </div>
            )}
          </div>

          {/* Gemini AI Analysis Section */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-purple-600" />
                <h2 className="font-bold text-base text-slate-900">تحلیل هوش مصنوعی Gemini</h2>
              </div>

              <button
                onClick={handleRunAiAnalysis}
                disabled={aiLoading}
                className="px-3.5 py-1.5 bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <Sparkles className={`w-3.5 h-3.5 ${aiLoading ? "animate-spin" : ""}`} />
                <span>{aiLoading ? "در حال استخراج تحلیل..." : "اجرای تحلیل Gemini"}</span>
              </button>
            </div>

            {latestAnalysis && latestAnalysis.structuredResult ? (
              <div className="space-y-4 text-xs">
                <div className="p-4 bg-purple-50/50 rounded-xl border border-purple-100">
                  <span className="font-bold text-purple-900 block mb-1">خلاصه وضعیت کسب‌وکار:</span>
                  <p className="text-slate-800 leading-relaxed">{latestAnalysis.structuredResult.businessSummary}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="font-bold text-slate-900 block mb-1">خدمات پیشنهادی اوروم‌سیما:</span>
                    <ul className="list-disc list-inside text-slate-700 space-y-1">
                      {(latestAnalysis.structuredResult.recommendedServices || []).map((srv: string, i: number) => (
                        <li key={i}>{srv}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="font-bold text-slate-900 block mb-1">فرصت‌های اصلی:</span>
                    <ul className="list-disc list-inside text-slate-700 space-y-1">
                      {(latestAnalysis.structuredResult.opportunityReasons || []).map((rsn: string, i: number) => (
                        <li key={i}>{rsn}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {latestAnalysis.structuredResult.recommendedNextAction && (
                  <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100 text-emerald-900">
                    <span className="font-bold">اقدام پیشنهادی برای تیم فروش: </span>
                    {latestAnalysis.structuredResult.recommendedNextAction}
                  </div>
                )}
              </div>
            ) : (
              <div className="p-8 text-center text-slate-400 text-xs">
                تحلیل هوش مصنوعی برای این سرنخ هنوز ایجاد نشده است.
              </div>
            )}
          </div>

          {/* Outreach Drafts Section */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-emerald-600" />
                <h2 className="font-bold text-base text-slate-900">پیش‌نویس پیام‌های اختصاصی (Outreach)</h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleCreateDraft("EMAIL", "fa")}
                  disabled={outreachLoading || lead.isDoNotContact}
                  className="px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 rounded-xl text-xs font-semibold transition-colors disabled:opacity-40"
                >
                  ایجاد پیش‌نویس (فارسی)
                </button>
                <button
                  onClick={() => handleCreateDraft("EMAIL", "de")}
                  disabled={outreachLoading || lead.isDoNotContact}
                  className="px-3 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 rounded-xl text-xs font-semibold transition-colors disabled:opacity-40"
                >
                  پیش‌نویس (آلمانی)
                </button>
              </div>
            </div>

            {lead.isDoNotContact && (
              <div className="p-3 bg-red-50 text-red-700 text-xs rounded-xl border border-red-200 mb-4">
                این سرنخ در لیست عدم تماس قرار دارد. ارسال یا تولید پیام مسدود شده است.
              </div>
            )}

            <div className="space-y-4">
              {(lead.outreachDrafts || []).length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs">
                  هنوز پیش‌نویسی تولید نشده است. با دکمه‌های بالا پیام متناسب با نیاز مشتری را بسازید.
                </div>
              ) : (
                lead.outreachDrafts.map((draft: any) => (
                  <div key={draft.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">{draft.subject || "بدون عنوان"}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-slate-200 font-mono uppercase">
                          {draft.channel} ({draft.language})
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => copyText(draft.id, `${draft.subject ? `${draft.subject}\n\n` : ""}${draft.body}`)}
                          className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg text-xs text-slate-700 flex items-center gap-1 font-medium transition-colors"
                        >
                          {copiedDraftId === draft.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span className="text-emerald-600">کپی شد</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>کپی متن</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="p-3 bg-white rounded-lg border border-slate-200 text-xs text-slate-800 leading-relaxed whitespace-pre-wrap font-sans">
                      {draft.body}
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                      <span>تولید شده توسط: {draft.generatedBy}</span>
                      <span>وضعیت: {draft.status}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Column (1 col): Provenance, Contacts & Activities */}
        <div className="space-y-6">
          {/* Provenance and Sources */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3 text-xs">
            <h3 className="font-bold text-slate-900 text-sm">منشأ و اصالت داده (Provenance)</h3>
            {(lead.sources || []).map((src: any) => (
              <div key={src.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5">
                <div className="flex items-center justify-between font-semibold text-slate-800">
                  <span>منبع: {src.provider?.displayName || "Manual"}</span>
                  <span className="text-[10px] text-slate-500 font-mono">
                    {new Date(src.retrievedAt).toLocaleDateString("fa-IR")}
                  </span>
                </div>
                {src.sourceUrl && (
                  <a
                    href={src.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-600 hover:underline ltr font-mono block truncate"
                  >
                    {src.sourceUrl}
                  </a>
                )}
                <div className="text-[11px] text-slate-500">
                  شناسه خارجی: <code className="font-mono text-slate-700">{src.externalId}</code>
                </div>
              </div>
            ))}
          </div>

          {/* Contact Details */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3 text-xs">
            <h3 className="font-bold text-slate-900 text-sm">راه‌های ارتباطی و شبکه‌های اجتماعی</h3>
            <div className="space-y-2">
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5" /> تلفن تماس:
                </span>
                {lead.phone ? (
                  <a href={`tel:${lead.phone}`} className="font-mono text-blue-600 hover:underline ltr font-medium">
                    {lead.phone}
                  </a>
                ) : (
                  <span className="font-mono text-slate-400 ltr">ثبت نشده</span>
                )}
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5" /> ایمیل:
                </span>
                {lead.email ? (
                  <a href={`mailto:${lead.email}`} className="font-mono text-blue-600 hover:underline ltr font-medium">
                    {lead.email}
                  </a>
                ) : (
                  <span className="font-mono text-slate-400 ltr">ثبت نشده</span>
                )}
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <MessageCircle className="w-3.5 h-3.5 text-emerald-600" /> واتساپ (WhatsApp):
                </span>
                {lead.whatsappPhone ? (
                  <a
                    href={`https://wa.me/${lead.whatsappPhone.replace(/[^0-9]/g, "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono text-emerald-600 font-semibold hover:underline ltr flex items-center gap-1"
                  >
                    <span>{lead.whatsappPhone}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ) : (
                  <span className="font-mono text-slate-400 ltr">ثبت نشده</span>
                )}
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded bg-pink-500 text-white flex items-center justify-center text-[8px] font-bold">IG</span>
                  اینستاگرام:
                </span>
                {lead.instagramUrl ? (
                  <a
                    href={lead.instagramUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono text-pink-600 font-semibold hover:underline ltr flex items-center gap-1 truncate max-w-[150px]"
                  >
                    <span>{lead.instagramUrl.replace(/^https?:\/\/(?:www\.)?instagram\.com\//i, "@")}</span>
                    <ExternalLink className="w-3 h-3 flex-shrink-0" />
                  </a>
                ) : (
                  <span className="font-mono text-slate-400 ltr">ثبت نشده</span>
                )}
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded bg-blue-600 text-white flex items-center justify-center text-[8px] font-bold">FB</span>
                  فیسبوک:
                </span>
                {lead.facebookUrl ? (
                  <a
                    href={lead.facebookUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono text-blue-700 font-semibold hover:underline ltr flex items-center gap-1 truncate max-w-[150px]"
                  >
                    <span>لینک صفحه</span>
                    <ExternalLink className="w-3 h-3 flex-shrink-0" />
                  </a>
                ) : (
                  <span className="font-mono text-slate-400 ltr">ثبت نشده</span>
                )}
              </div>
            </div>
          </div>

          {/* Activity Log */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3 text-xs">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
              <History className="w-4 h-4 text-slate-500" />
              <span>تاریخچه فعالیت‌ها</span>
            </h3>
            <div className="space-y-2.5 max-h-72 overflow-y-auto">
              {(lead.activities || []).map((act: any) => (
                <div key={act.id} className="p-2 rounded bg-slate-50 text-[11px]">
                  <p className="text-slate-800 leading-relaxed">{act.description}</p>
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    {new Date(act.createdAt).toLocaleString("fa-IR")}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

