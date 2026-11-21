"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Layers,
  Building2,
  FolderGit2,
  Search,
  Filter,
  Download,
  ExternalLink,
  Phone,
  Mail,
  Instagram,
  MessageCircle,
  Sparkles,
  Globe,
  Loader2,
  ChevronRight,
  ChevronLeft,
  ArrowUpDown,
  Eye,
  Clock,
  Calendar,
} from "lucide-react";

function formatDiscoveryDateTime(dateStr: string | Date | undefined | null) {
  if (!dateStr) return { date: "—", time: "", relative: "" };
  try {
    const d = new Date(dateStr);
    const dateFormatted = d.toLocaleDateString("fa-IR", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
    const timeFormatted = d.toLocaleTimeString("fa-IR", {
      hour: "2-digit",
      minute: "2-digit",
    });

    const diffMs = Date.now() - d.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    let relative = "";
    if (diffMins < 1) relative = "لحظاتی پیش";
    else if (diffMins < 60) relative = `${diffMins.toLocaleString("fa-IR")} دقیقه پیش`;
    else if (diffHours < 24) relative = `${diffHours.toLocaleString("fa-IR")} ساعت پیش`;
    else if (diffDays === 1) relative = "دیروز";
    else if (diffDays < 7) relative = `${diffDays.toLocaleString("fa-IR")} روز پیش`;

    return {
      date: dateFormatted,
      time: timeFormatted,
      relative,
    };
  } catch {
    return { date: String(dateStr), time: "", relative: "" };
  }
}

export default function OpportunitiesPage() {
  const [opportunities, setOpportunities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [type, setType] = useState<"ALL" | "BUSINESS" | "PROJECT">("ALL");
  const [priority, setPriority] = useState<string>("");
  const [sortBy, setSortBy] = useState<"createdAt" | "score" | "priority" | "lastSeenAt">("createdAt");
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [stats, setStats] = useState({
    totalOpportunities: 0,
    businessCount: 0,
    projectCount: 0,
    highPriorityCount: 0,
  });

  const fetchOpportunities = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (type !== "ALL") params.set("type", type);
      if (priority) params.set("priority", priority);
      if (search.trim()) params.set("search", search.trim());
      params.set("sortBy", sortBy);
      params.set("sortOrder", sortOrder);
      params.set("page", page.toString());
      params.set("limit", "20");

      const res = await fetch(`/api/opportunities?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "خطا در دریافت لیست فرصت‌ها");

      setOpportunities(data.opportunities || []);
      setTotalPages(data.pagination?.totalPages || 1);
      setTotalCount(data.pagination?.total || 0);
      if (data.stats) setStats(data.stats);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [type, priority, search, sortBy, sortOrder, page]);

  useEffect(() => {
    fetchOpportunities();
  }, [fetchOpportunities]);

  function handleExportCsv() {
    const params = new URLSearchParams();
    if (type !== "ALL") params.set("type", type);
    if (priority) params.set("priority", priority);
    window.open(`/api/opportunities/export?${params.toString()}`, "_blank");
  }

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Layers className="w-7 h-7 text-blue-500" />
            فرصت‌های یکپارچه و مدیریت سرنخ‌ها (CRM V2)
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            موتور دوگانه شناسایی فرصت‌های ساخت وب‌سایت برای کسب‌وکارها و مناقصات و پروژه‌های توسعه نرم‌افزار
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="/api/projects/export?type=all"
            download="motor_b_all_listings.csv"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-600/10 hover:bg-purple-600/20 text-purple-300 text-xs font-medium border border-purple-500/30 transition shadow-sm"
            title="دانلود تمام آگهی‌های موتور ب در قالب فایل اکسل/CSV"
          >
            <Download className="w-3.5 h-3.5 text-purple-400" />
            <span>خروجی تمام آگهی‌های موتور B</span>
          </a>
          <a
            href="/api/projects/export?type=direct"
            download="motor_b_direct_contact_listings.csv"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600/10 hover:bg-amber-600/20 text-amber-300 text-xs font-medium border border-amber-500/30 transition shadow-sm"
            title="دانلود آگهی‌های دارای ایمیل، تلفن، تلگرام یا ارتباط مستقیم"
          >
            <Download className="w-3.5 h-3.5 text-amber-400" />
            <span>خروجی ارتباط مستقیم موتور B</span>
          </a>
          <Link
            href="/discover?tab=export"
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-300 text-xs font-medium border border-emerald-500/30 transition shadow-sm"
          >
            <Filter className="w-3.5 h-3.5 text-emerald-400" />
            <span>فیلتر و خروجی کسب‌وکارها</span>
          </Link>
          <Link
            href="/discover"
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition shadow-lg shadow-blue-600/20"
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>کشف کسب‌وکار</span>
          </Link>
          <Link
            href="/discover/projects"
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition shadow-lg shadow-indigo-600/20"
          >
            <FolderGit2 className="w-3.5 h-3.5" />
            <span>کشف پروژه‌ها</span>
          </Link>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
          <span className="text-xs text-slate-400 block">کل فرصت‌های ثبت شده</span>
          <span className="text-2xl font-bold text-white font-mono mt-1 block">
            {stats.totalOpportunities}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
          <span className="text-xs text-blue-400 block flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5" />
            سرنخ‌های کسب‌وکار (Engine A)
          </span>
          <span className="text-2xl font-bold text-blue-400 font-mono mt-1 block">
            {stats.businessCount}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
          <span className="text-xs text-purple-400 block flex items-center gap-1.5">
            <FolderGit2 className="w-3.5 h-3.5" />
            پروژه‌ها و مناقصات (Engine B)
          </span>
          <span className="text-2xl font-bold text-purple-400 font-mono mt-1 block">
            {stats.projectCount}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
          <span className="text-xs text-amber-400 block">فرصت‌های با اولویت بالا</span>
          <span className="text-2xl font-bold text-amber-400 font-mono mt-1 block">
            {stats.highPriorityCount}
          </span>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Type Tabs */}
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 w-full md:w-auto">
            <button
              onClick={() => { setType("ALL"); setPage(1); }}
              className={`flex-1 md:flex-initial px-4 py-2 rounded-lg text-xs font-medium transition ${
                type === "ALL"
                  ? "bg-slate-800 text-white shadow"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              همه فرصت‌ها ({totalCount})
            </button>
            <button
              onClick={() => { setType("BUSINESS"); setPage(1); }}
              className={`flex-1 md:flex-initial flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium transition ${
                type === "BUSINESS"
                  ? "bg-blue-600 text-white shadow"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              کسب‌وکارها ({stats.businessCount})
            </button>
            <button
              onClick={() => { setType("PROJECT"); setPage(1); }}
              className={`flex-1 md:flex-initial flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium transition ${
                type === "PROJECT"
                  ? "bg-purple-600 text-white shadow"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <FolderGit2 className="w-3.5 h-3.5" />
              پروژه‌ها و مناقصات ({stats.projectCount})
            </button>
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="جستجو در نام، مهارت، شهر..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-10 pl-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Priority Filter */}
          <div className="flex items-center gap-2 w-full md:w-auto">
            <select
              value={priority}
              onChange={(e) => { setPriority(e.target.value); setPage(1); }}
              className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-blue-500"
            >
              <option value="">تمام اولویت‌ها</option>
              <option value="HIGH">اولویت بالا (High)</option>
              <option value="MEDIUM">اولویت متوسط (Medium)</option>
              <option value="LOW">اولویت عادی (Low)</option>
            </select>
          </div>

          {/* Sort Selector */}
          <div className="flex items-center gap-1.5 w-full md:w-auto">
            <ArrowUpDown className="w-3.5 h-3.5 text-blue-400 hidden sm:block" />
            <select
              value={`${sortBy}-${sortOrder}`}
              onChange={(e) => {
                const [sb, so] = e.target.value.split("-");
                setSortBy(sb as any);
                setSortOrder(so as any);
                setPage(1);
              }}
              className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-blue-300 font-medium focus:outline-none focus:border-blue-500"
            >
              <option value="createdAt-desc">جدیدترین کشف‌شده (پیش‌فرض)</option>
              <option value="createdAt-asc">قدیمی‌ترین کشف‌شده</option>
              <option value="score-desc">بالاترین امتیاز تناسب</option>
              <option value="priority-desc">بیشترین اولویت</option>
              <option value="lastSeenAt-desc">آخرین مانیتورینگ / بررسی</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
            <span className="text-xs text-slate-400">در حال بارگذاری فرصت‌ها...</span>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-red-400 text-sm">
            {error}
          </div>
        ) : opportunities.length === 0 ? (
          <div className="p-16 text-center space-y-3">
            <Layers className="w-12 h-12 text-slate-600 mx-auto" />
            <h3 className="text-base font-semibold text-white">فرصتی با این مشخصات یافت نشد</h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              می‌توانید فیلترهای جستجو را بازنشانی کرده یا از بخش کشف، پویش جدیدی برای استخراج زنده داده‌ها اجرا کنید.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800 font-medium">
                <tr>
                  <th className="py-3 px-4">عنوان / نهاد</th>
                  <th className="py-3 px-4">نوع</th>
                  <th className="py-3 px-4">موقعیت</th>
                  <th className="py-3 px-4 text-center">امتیاز تناسب</th>
                  <th className="py-3 px-4">کانال‌های ارتباطی / پشته</th>
                  <th className="py-3 px-4">تاریخ و ساعت کشف</th>
                  <th className="py-3 px-4">وضعیت</th>
                  <th className="py-3 px-4 text-center">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {opportunities.map((opp) => {
                  const isBiz = opp.type === "BUSINESS_LEAD" || opp.type === "BUSINESS";
                  const bLead = opp.businessLead;
                  const prj = opp.projectListing;
                  const score = opp.scoreOverall;

                  return (
                    <tr key={opp.id} className="hover:bg-slate-800/30 transition">
                      {/* Title & Domain/Client */}
                      <td className="py-3 px-4">
                        <div className="space-y-1">
                          <Link
                            href={`/opportunities/${opp.id}`}
                            className="font-semibold text-white hover:text-blue-400 transition text-sm block"
                          >
                            {opp.title}
                          </Link>
                          {isBiz ? (
                            <span className="text-[11px] text-slate-400 block ltr text-right">
                              {bLead?.officialWebsiteUrl || "بدون وب‌سایت کشف‌شده"}
                            </span>
                          ) : (
                            <span className="text-[11px] text-purple-400 block">
                              کارفرما: {prj?.clientDisplayName || "نامشخص"} {prj?.budgetMin ? `• ${prj.budgetMin} ${prj.currency}` : ""}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Type Badge */}
                      <td className="py-3 px-4">
                        {isBiz ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20">
                            <Building2 className="w-3 h-3" />
                            کسب‌وکار
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-medium bg-purple-500/10 text-purple-400 border border-purple-500/20">
                            <FolderGit2 className="w-3 h-3" />
                            پروژه / مناقصه
                          </span>
                        )}
                      </td>

                      {/* Location */}
                      <td className="py-3 px-4">
                        <span className="text-slate-300 block">{opp.city}</span>
                        <span className="text-[10px] text-slate-500 block">{opp.countryName}</span>
                      </td>

                      {/* Opportunity Score */}
                      <td className="py-3 px-4 text-center">
                        {score !== null ? (
                          <span
                            className={`inline-block px-2.5 py-1 rounded-lg font-mono font-bold text-xs ${
                              score >= 75
                                ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                                : score >= 50
                                ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                                : "bg-slate-800 text-slate-400"
                            }`}
                          >
                            {score}%
                          </span>
                        ) : (
                          <span className="text-slate-600 font-mono">-</span>
                        )}
                      </td>

                      {/* Contact / Skills Channels */}
                      <td className="py-3 px-4">
                        {isBiz ? (
                          <div className="flex items-center gap-2 text-slate-400">
                            {bLead?.phone && <span title={bLead.phone}><Phone className="w-3.5 h-3.5 text-slate-300" /></span>}
                            {bLead?.email && <span title={bLead.email}><Mail className="w-3.5 h-3.5 text-blue-400" /></span>}
                            {bLead?.whatsappPhone && <span title={bLead.whatsappPhone}><MessageCircle className="w-3.5 h-3.5 text-green-400" /></span>}
                            {bLead?.instagramUrl && <span title={bLead.instagramUrl}><Instagram className="w-3.5 h-3.5 text-pink-400" /></span>}
                            {!bLead?.phone && !bLead?.email && !bLead?.whatsappPhone && !bLead?.instagramUrl && (
                              <span className="text-[10px] text-slate-600">در حال تکمیل</span>
                            )}
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-1 max-w-[200px]">
                            {Array.isArray(prj?.requiredSkills) && (prj.requiredSkills as string[]).slice(0, 3).map((s) => (
                              <span key={s} className="text-[9px] bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded font-mono">
                                {s}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>

                      {/* Discovery Date & Time */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        {(() => {
                          const dt = formatDiscoveryDateTime(opp.createdAt);
                          return (
                            <div className="flex flex-col gap-0.5">
                              <div className="flex items-center gap-1.5 text-slate-200 font-medium">
                                <Clock className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
                                <span className="font-mono text-xs">{dt.time}</span>
                                <span className="text-slate-500 text-[11px]">•</span>
                                <span className="text-[11px] text-slate-300">{dt.date}</span>
                              </div>
                              {dt.relative && (
                                <span className="text-[10px] text-blue-400 font-medium pr-5">
                                  ({dt.relative})
                                </span>
                              )}
                            </div>
                          );
                        })()}
                      </td>

                      {/* Priority / Status */}
                      <td className="py-3 px-4">
                        <div className="flex flex-col gap-1 items-start">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[10px] font-medium ${
                              opp.priority === "HIGH"
                                ? "bg-red-500/10 text-red-400 border border-red-500/20"
                                : opp.priority === "MEDIUM"
                                ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                                : "bg-slate-800 text-slate-400"
                            }`}
                          >
                            {opp.priority}
                          </span>
                          {(() => {
                            const q = Array.isArray(opp.tags)
                              ? opp.tags.find((t: any) => typeof t === "string" && t.startsWith("QUALITY:"))?.split(":")[1]
                              : null;
                            if (q === "REJECTED" || opp.status === "ARCHIVED") {
                              return (
                                <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-rose-950 text-rose-300 border border-rose-800">
                                  رد‌شده (REJECTED)
                                </span>
                              );
                            }
                            if (q === "LOW_CONFIDENCE") {
                              return (
                                <span className="px-1.5 py-0.2 rounded text-[9px] font-medium bg-slate-800 text-slate-400 border border-slate-700">
                                  اطمینان پایین
                                </span>
                              );
                            }
                            if (q === "NEEDS_REVIEW") {
                              return (
                                <span className="px-1.5 py-0.2 rounded text-[9px] font-medium bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                  نیازمند بررسی
                                </span>
                              );
                            }
                            if (q === "VERIFIED") {
                              return (
                                <span className="px-1.5 py-0.2 rounded text-[9px] font-medium bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                  تایید هویت
                                </span>
                              );
                            }
                            return null;
                          })()}
                        </div>
                      </td>

                      {/* Action */}
                      <td className="py-3 px-4 text-center">
                        <Link
                          href={`/opportunities/${opp.id}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition text-xs font-medium"
                        >
                          <Eye className="w-3.5 h-3.5 text-blue-400" />
                          <span>مشاهده پرونده</span>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-800 flex items-center justify-between">
            <span className="text-xs text-slate-400">
              نمایش صفحه {page} از {totalPages} (مجموع {totalCount} فرصت)
            </span>
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white disabled:opacity-40 transition"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white disabled:opacity-40 transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
