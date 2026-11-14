"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Users,
  Search,
  Filter,
  Download,
  Upload,
  Plus,
  Globe,
  Phone,
  Mail,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  ExternalLink,
  Loader2,
  X,
  CheckCircle2,
  MessageCircle,
} from "lucide-react";

export default function LeadsPage() {
  const [leads, setLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Filters
  const [search, setSearch] = useState("");
  const [country, setCountry] = useState("");
  const [status, setStatus] = useState("");
  const [hasWebsite, setHasWebsite] = useState("");

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  // Form states
  const [createForm, setCreateForm] = useState({
    name: "",
    countryCode: "DE",
    countryName: "Germany",
    city: "Berlin",
    address: "",
    websiteUrl: "",
    phone: "",
    email: "",
  });
  const [importCsvText, setImportCsvText] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const fetchLeads = useCallback(async (searchQuery = search) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "15",
      });
      if (searchQuery) params.set("q", searchQuery);
      if (country) params.set("country", country);
      if (status) params.set("status", status);
      if (hasWebsite) params.set("hasWebsite", hasWebsite);

      const res = await fetch(`/api/leads?${params.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setLeads(data.leads || []);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 1);
      }
    } finally {
      setLoading(false);
    }
  }, [page, country, status, hasWebsite, search]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    fetchLeads(search);
  }

  async function handleCreateLead(e: React.FormEvent) {
    e.preventDefault();
    setActionLoading(true);
    setActionMsg(null);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(createForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "خطا در ثبت سرنخ");

      setShowCreateModal(false);
      setCreateForm({
        name: "",
        countryCode: "DE",
        countryName: "Germany",
        city: "Berlin",
        address: "",
        websiteUrl: "",
        phone: "",
        email: "",
      });
      fetchLeads();
    } catch (err: any) {
      setActionMsg(err.message);
    } finally {
      setActionLoading(false);
    }
  }

  async function handleImportCsv(e: React.FormEvent) {
    e.preventDefault();
    setActionLoading(true);
    setActionMsg(null);
    try {
      const res = await fetch("/api/leads/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csvText: importCsvText }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "خطا در بارگذاری فایل CSV");

      setShowImportModal(false);
      setImportCsvText("");
      fetchLeads();
    } catch (err: any) {
      setActionMsg(err.message);
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Main Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-900">مدیریت سرنخ‌ها و فرصت‌ها (CRM)</h1>
          <p className="text-sm text-slate-500 mt-1">
            مشاهده، غربالگری، ممیزی فنی و پیگیری وضعیت کسب‌وکارهای کشف‌شده
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="/api/leads/export"
            download
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>خروجی CSV</span>
          </a>

          <button
            onClick={() => setShowImportModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors"
          >
            <Upload className="w-4 h-4 text-slate-500" />
            <span>ورود از CSV</span>
          </button>

          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-600/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>ثبت سرنخ دستی</span>
          </button>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center gap-3">
        <form onSubmit={handleSearchSubmit} className="flex-1 w-full relative">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو بر اساس نام کسب‌وکار، دامنه سایت یا شهر..."
            className="w-full pr-10 pl-4 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </form>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          {/* Country filter */}
          <select
            value={country}
            onChange={(e) => {
              setCountry(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-700 bg-white focus:outline-none"
          >
            <option value="">همه کشورها</option>
            <option value="DE">آلمان (DE)</option>
            <option value="AE">امارات (AE)</option>
            <option value="FR">فرانسه (FR)</option>
          </select>

          {/* Website filter */}
          <select
            value={hasWebsite}
            onChange={(e) => {
              setHasWebsite(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-700 bg-white focus:outline-none"
          >
            <option value="">وضعیت وب‌سایت (همه)</option>
            <option value="true">دارای وب‌سایت</option>
            <option value="false">فاقد وب‌سایت</option>
          </select>

          {/* Status filter */}
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-700 bg-white focus:outline-none"
          >
            <option value="">همه وضعیت‌ها</option>
            <option value="NEW">جدید</option>
            <option value="QUALIFIED">ارزیابی‌شده</option>
            <option value="HIGH_PRIORITY">اولویت بالا</option>
            <option value="CONTACTED_MANUALLY">ارتباط برقرار شده</option>
            <option value="DO_NOT_CONTACT">عدم تماس</option>
          </select>
        </div>
      </div>

      {/* Leads Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-16 text-center text-slate-400 flex flex-col items-center justify-center gap-2">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            <span className="text-xs">در حال بارگذاری سرنخ‌ها...</span>
          </div>
        ) : leads.length === 0 ? (
          <div className="p-16 text-center">
            <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-700 font-medium text-sm">هیچ موردی مطابق فیلترهای انتخابی یافت نشد.</p>
            <p className="text-slate-400 text-xs mt-1">می‌توانید فیلترها را ریست کنید یا سرنخ جدید کشف نمایید.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <tr>
                  <th className="py-3.5 px-4">کسب‌وکار</th>
                  <th className="py-3.5 px-4">موقعیت</th>
                  <th className="py-3.5 px-4">وضعیت وب‌سایت</th>
                  <th className="py-3.5 px-4">کانال‌های ارتباطی</th>
                  <th className="py-3.5 px-4">امتیاز فرصت</th>
                  <th className="py-3.5 px-4">وضعیت لید</th>
                  <th className="py-3.5 px-4 text-left">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* Business Name */}
                    <td className="py-3.5 px-4">
                      <div>
                        <Link href={`/leads/${lead.id}`} className="font-bold text-slate-900 hover:text-blue-600 text-sm">
                          {lead.name}
                        </Link>
                        <span className="text-[11px] text-slate-500 block mt-0.5 truncate max-w-xs">
                          {lead.industry?.name || "صنعت ثبت‌نشده"}
                        </span>
                      </div>
                    </td>

                    {/* Location */}
                    <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                      <span>{lead.city}</span>
                      <span className="text-slate-400 mr-1">({lead.countryCode})</span>
                    </td>

                    {/* Website */}
                    <td className="py-3.5 px-4">
                      {lead.websiteUrl ? (
                        <a
                          href={lead.websiteUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-blue-600 hover:underline ltr font-mono text-[11px]"
                        >
                          <Globe className="w-3.5 h-3.5 flex-shrink-0" />
                          <span className="truncate max-w-[160px]">{lead.normalizedDomain || lead.websiteUrl}</span>
                        </a>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-amber-600 font-medium">
                          <Globe className="w-3.5 h-3.5 text-amber-400" />
                          بدون وب‌سایت
                        </span>
                      )}
                    </td>

                    {/* Contacts */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 text-slate-500">
                        {lead.phone && (
                          <a
                            href={`tel:${lead.phone}`}
                            title={`تلفن: ${lead.phone}`}
                            className="p-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                          >
                            <Phone className="w-3.5 h-3.5" />
                          </a>
                        )}
                        {lead.whatsappPhone && (
                          <a
                            href={`https://wa.me/${lead.whatsappPhone.replace(/[^0-9]/g, "")}`}
                            target="_blank"
                            rel="noreferrer"
                            title={`واتساپ: ${lead.whatsappPhone}`}
                            className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-colors"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </a>
                        )}
                        {lead.instagramUrl && (
                          <a
                            href={lead.instagramUrl}
                            target="_blank"
                            rel="noreferrer"
                            title={`اینستاگرام: ${lead.instagramUrl}`}
                            className="px-1.5 py-0.5 rounded-md bg-gradient-to-tr from-amber-500 via-pink-500 to-purple-600 text-white font-bold text-[9px] hover:opacity-90 transition-opacity"
                          >
                            IG
                          </a>
                        )}
                        {lead.facebookUrl && (
                          <a
                            href={lead.facebookUrl}
                            target="_blank"
                            rel="noreferrer"
                            title={`فیسبوک: ${lead.facebookUrl}`}
                            className="px-1.5 py-0.5 rounded-md bg-blue-600 text-white font-bold text-[9px] hover:bg-blue-700 transition-colors"
                          >
                            FB
                          </a>
                        )}
                        {lead.email && (
                          <a
                            href={`mailto:${lead.email}`}
                            title={`ایمیل: ${lead.email}`}
                            className="p-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                          >
                            <Mail className="w-3.5 h-3.5" />
                          </a>
                        )}
                        {!lead.phone && !lead.email && !lead.instagramUrl && !lead.facebookUrl && !lead.whatsappPhone && (
                          <span className="text-slate-400 text-[11px]">—</span>
                        )}
                      </div>
                    </td>

                    {/* Opportunity Score */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`font-bold px-2 py-0.5 rounded-lg text-xs ${
                            (lead.opportunityScore || 0) >= 75
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : (lead.opportunityScore || 0) >= 50
                              ? "bg-blue-50 text-blue-700 border border-blue-200"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {lead.opportunityScore ?? "—"}
                        </span>
                        <span className="text-[10px] text-slate-400">/ ۱۰۰</span>
                      </div>
                    </td>

                    {/* Lead Status */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                          lead.leadStatus === "HIGH_PRIORITY"
                            ? "bg-emerald-100 text-emerald-800"
                            : lead.leadStatus === "DO_NOT_CONTACT"
                            ? "bg-red-100 text-red-800"
                            : lead.leadStatus === "QUALIFIED"
                            ? "bg-blue-100 text-blue-800"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {lead.leadStatus === "HIGH_PRIORITY"
                          ? "اولویت بالا"
                          : lead.leadStatus === "DO_NOT_CONTACT"
                          ? "عدم تماس"
                          : lead.leadStatus === "QUALIFIED"
                          ? "واجد شرایط"
                          : "جدید"}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-left whitespace-nowrap">
                      <Link
                        href={`/leads/${lead.id}`}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-blue-600 hover:text-white rounded-lg text-slate-700 text-xs font-semibold transition-all inline-block"
                      >
                        پرونده کامل
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
          <div>
            نمایش صفحه {page} از {totalPages} (مجموع {total} رکورد)
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
              disabled={page <= 1}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
              disabled={page >= totalPages}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Manual Lead Creation Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-bold text-slate-900 text-base">ثبت دستی سرنخ جدید</h2>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {actionMsg && (
              <div className="p-3 bg-red-50 text-red-700 text-xs rounded-xl border border-red-200">
                {actionMsg}
              </div>
            )}

            <form onSubmit={handleCreateLead} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">نام کسب‌وکار *</label>
                <input
                  type="text"
                  required
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                  placeholder="مثال: Hamburg Leather Goods GmbH"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">کشور</label>
                  <select
                    value={createForm.countryCode}
                    onChange={(e) =>
                      setCreateForm({
                        ...createForm,
                        countryCode: e.target.value,
                        countryName: e.target.value === "DE" ? "Germany" : e.target.value === "AE" ? "UAE" : "France",
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="DE">آلمان (Germany)</option>
                    <option value="AE">امارات (UAE)</option>
                    <option value="FR">فرانسه (France)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">شهر *</label>
                  <input
                    type="text"
                    required
                    value={createForm.city}
                    onChange={(e) => setCreateForm({ ...createForm, city: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 ltr"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">آدرس وب‌سایت</label>
                <input
                  type="text"
                  value={createForm.websiteUrl}
                  onChange={(e) => setCreateForm({ ...createForm, websiteUrl: e.target.value })}
                  placeholder="https://example.de"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 ltr"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">شماره تماس</label>
                  <input
                    type="text"
                    value={createForm.phone}
                    onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                    placeholder="+49 ..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 ltr"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">ایمیل کاری</label>
                  <input
                    type="email"
                    value={createForm.email}
                    onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                    placeholder="info@..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 ltr"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl hover:bg-slate-50 font-medium"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-500 font-semibold flex items-center gap-1.5"
                >
                  {actionLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  ثبت در سامانه
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CSV Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-bold text-slate-900 text-base">ورود دسته‌ای از طریق CSV</h2>
              <button onClick={() => setShowImportModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              ستون‌های الزامی در سطر اول: <code className="bg-slate-100 px-1 py-0.5 rounded font-mono">name, country, city, website, phone, email</code>
            </p>

            <form onSubmit={handleImportCsv} className="space-y-3 text-xs">
              <textarea
                required
                rows={6}
                value={importCsvText}
                onChange={(e) => setImportCsvText(e.target.value)}
                placeholder={`name,country,city,website,phone,email\n"Alpha Retail GmbH","Germany","Berlin","https://alpha-retail-demo.de","+4930123","info@alpha.de"`}
                className="w-full p-3 rounded-xl border border-slate-200 text-xs font-mono ltr focus:outline-none focus:ring-2 focus:ring-blue-500"
              />

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowImportModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl hover:bg-slate-50 font-medium"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-500 font-semibold flex items-center gap-1.5"
                >
                  {actionLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  پردازش و ذخیره
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

