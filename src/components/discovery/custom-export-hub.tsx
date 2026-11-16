"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  FileSpreadsheet,
  Download,
  Send,
  Filter,
  CheckCircle2,
  Globe,
  Phone,
  Mail,
  Instagram,
  MapPin,
  Calendar,
  Search,
  RefreshCw,
  Sparkles,
  Building2,
  AlertCircle,
  Loader2,
  SlidersHorizontal,
  Layers,
} from "lucide-react";

interface ExportPreview {
  totalCount: number;
  withoutWebsiteCount: number;
  hasInstagramCount: number;
  hasPhoneCount: number;
  hasEmailCount: number;
  sampleRecords: Array<{
    id: string;
    name: string;
    category: string;
    country: string;
    city: string;
    websiteUrl: string | null;
    hasInstagram: boolean;
    hasPhone: boolean;
    hasEmail: boolean;
    createdAt: string;
  }>;
}

const COUNTRIES = [
  { code: "ALL", label: "🌐 تمامی کشورها (سراسر جهان)" },
  { code: "DE", label: "🇩🇪 آلمان (Germany)" },
  { code: "CA", label: "🇨🇦 کانادا (Canada)" },
  { code: "AE", label: "🇦🇪 امارات متحده عربی (UAE)" },
  { code: "GB", label: "🇬🇧 انگلستان (United Kingdom)" },
  { code: "US", label: "🇺🇸 ایالات متحده (United States)" },
  { code: "TR", label: "🇹🇷 ترکیه (Turkey)" },
  { code: "IR", label: "🇮🇷 ایران (Iran)" },
];

const INDUSTRIES = [
  { key: "ALL", label: "🏢 تمامی اصناف و حوزه‌ها" },
  { key: "dentist_medical", label: "🦷 کلینیک‌های دندانپزشکی، پزشکی و سلامت" },
  { key: "law_finance", label: "⚖️ دفاتر وکالت، حقوقی و مشاوره مالی" },
  { key: "architecture_construction", label: "🏗️ شرکت‌های ساختمانی، معماری و دکوراسیون" },
  { key: "boutiques_fashion", label: "👗 فروشگاه‌های پوشاک، کیف، کفش و مد" },
  { key: "hospitality_tourism", label: "🏨 هتل‌ها، رستوران‌های لوکس و گردشگری" },
  { key: "industrial_manufacturing", label: "⚙️ کارخانجات، کارگاه‌ها و صنایع تولیدی" },
  { key: "automotive", label: "🚗 خودرو، نمایشگاه‌ها و خدمات تعمیرگاهی" },
  { key: "import_export_logistics", label: "🚢 بازرگانی، واردات، صادرات و لجستیک" },
];

export default function CustomExportHub() {
  // Filter States
  const [countryCode, setCountryCode] = useState("ALL");
  const [city, setCity] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [industryKey, setIndustryKey] = useState("ALL");
  const [websiteFilter, setWebsiteFilter] = useState<"ALL" | "WITHOUT_WEBSITE" | "WITH_WEBSITE">("ALL");
  const [contactFilter, setContactFilter] = useState<
    "ALL" | "HAS_INSTAGRAM" | "HAS_PHONE" | "HAS_EMAIL" | "HAS_WHATSAPP" | "HAS_ANY_DIRECT_CONTACT"
  >("ALL");
  const [dateRange, setDateRange] = useState<"ALL" | "TODAY" | "YESTERDAY" | "LAST_7_DAYS" | "LAST_30_DAYS" | "CUSTOM">("ALL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [priority, setPriority] = useState<"ALL" | "HIGH" | "MEDIUM" | "LOW">("ALL");

  // UI & Execution States
  const [preview, setPreview] = useState<ExportPreview | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [sendingWhatsApp, setSendingWhatsApp] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);

  // Active filter payload
  const currentFilters = {
    countryCode,
    city: city.trim() || undefined,
    searchTerm: searchTerm.trim() || undefined,
    industryKey: industryKey !== "ALL" ? industryKey : undefined,
    websiteFilter,
    contactFilter,
    dateRange,
    startDate: dateRange === "CUSTOM" && startDate ? startDate : undefined,
    endDate: dateRange === "CUSTOM" && endDate ? endDate : undefined,
    priority: priority !== "ALL" ? priority : undefined,
  };

  // Fetch preview counts & samples with debouncing
  const fetchPreview = useCallback(async () => {
    setLoadingPreview(true);
    try {
      const res = await fetch("/api/business/export/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(currentFilters),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setPreview(data.preview);
      }
    } catch {
      // preview error
    } finally {
      setLoadingPreview(false);
    }
  }, [
    countryCode,
    city,
    searchTerm,
    industryKey,
    websiteFilter,
    contactFilter,
    dateRange,
    startDate,
    endDate,
    priority,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchPreview();
    }, 300);
    return () => clearTimeout(timer);
  }, [fetchPreview]);

  // Handle direct browser download
  async function handleDownloadCsv() {
    setDownloading(true);
    setMessage(null);
    try {
      const res = await fetch("/api/business/export/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(currentFilters),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "خطا در تولید فایل خروجی اکسل");
      }

      const blob = await res.blob();
      const contentDisposition = res.headers.get("Content-Disposition");
      let filename = "urumsima-business-leads.csv";
      if (contentDisposition && contentDisposition.includes("filename=")) {
        const match = contentDisposition.match(/filename="?([^"]+)"?/);
        if (match && match[1]) filename = match[1];
      }

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();

      setMessage({ text: `فایل با موفقیت دانلود شد (${preview?.totalCount ?? 0} کسب‌وکار).`, type: "success" });
      setTimeout(() => setMessage(null), 5000);
    } catch (err: any) {
      setMessage({ text: err.message, type: "error" });
    } finally {
      setDownloading(false);
    }
  }

  // Handle WhatsApp dispatch
  async function handleSendToWhatsApp() {
    setSendingWhatsApp(true);
    setMessage(null);
    try {
      const res = await fetch("/api/business/export/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filters: currentFilters,
          recipientPhone: "989145120736",
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "خطا در ارسال فایل به واتساپ");

      setMessage({
        text: `فایل اکسل با موفقیت به واتساپ (+989145120736) ارسال شد (${data.result?.recordCount ?? 0} کسب‌وکار).`,
        type: "success",
      });
      setTimeout(() => setMessage(null), 6000);
    } catch (err: any) {
      setMessage({ text: err.message, type: "error" });
    } finally {
      setSendingWhatsApp(false);
    }
  }

  // Quick Preset Handlers
  function applyPreset(preset: string) {
    if (preset === "RESET") {
      setCountryCode("ALL");
      setCity("");
      setSearchTerm("");
      setIndustryKey("ALL");
      setWebsiteFilter("ALL");
      setContactFilter("ALL");
      setDateRange("ALL");
      setStartDate("");
      setEndDate("");
      setPriority("ALL");
    } else if (preset === "DE_NO_WEBSITE") {
      setCountryCode("DE");
      setWebsiteFilter("WITHOUT_WEBSITE");
      setContactFilter("ALL");
      setDateRange("ALL");
    } else if (preset === "CA_INSTAGRAM") {
      setCountryCode("CA");
      setContactFilter("HAS_INSTAGRAM");
      setWebsiteFilter("ALL");
      setDateRange("ALL");
    } else if (preset === "AE_RECENT") {
      setCountryCode("AE");
      setDateRange("LAST_7_DAYS");
      setWebsiteFilter("ALL");
    } else if (preset === "TODAY_YESTERDAY") {
      setCountryCode("ALL");
      setDateRange("LAST_7_DAYS");
      setWebsiteFilter("ALL");
    } else if (preset === "PHONE_TARGETS") {
      setContactFilter("HAS_PHONE");
      setWebsiteFilter("WITHOUT_WEBSITE");
    }
  }

  return (
    <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <FileSpreadsheet className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                مرکز پیشرفته فیلتر و استخراج سفارشی کسب‌وکارها (Custom Export Hub)
              </h2>
              <p className="text-xs text-slate-400">
                بر اساس هر نوع فیلتر دلخواه (کشور، فاقد وب‌سایت، اینستاگرام، تلفن، بازه زمانی دیروز/امروز/هفته پیش یا کل دیتابیس) خروجی کامل تهیه کنید.
              </p>
            </div>
          </div>
        </div>

        {/* Action notification banner */}
        {message && (
          <div
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium border ${
              message.type === "success"
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                : "bg-red-500/10 border-red-500/30 text-red-400"
            }`}
          >
            {message.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
        )}
      </div>

      {/* Quick Presets Bar */}
      <div className="space-y-2">
        <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          فیلترهای آماده پرکاربرد (یک‌کلیکی):
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => applyPreset("RESET")}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition border border-slate-700 flex items-center gap-1.5"
          >
            <RefreshCw className="w-3 h-3 text-slate-400" />
            <span>پاکسازی فیلترها (کل دیتابیس)</span>
          </button>

          <button
            onClick={() => applyPreset("DE_NO_WEBSITE")}
            className="px-3 py-1.5 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 text-xs font-medium transition border border-blue-500/30"
          >
            🇩🇪 آلمان: فقط بدون وب‌سایت
          </button>

          <button
            onClick={() => applyPreset("CA_INSTAGRAM")}
            className="px-3 py-1.5 rounded-lg bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 text-xs font-medium transition border border-purple-500/30"
          >
            🇨🇦 کانادا: فقط دارای اینستاگرام
          </button>

          <button
            onClick={() => applyPreset("AE_RECENT")}
            className="px-3 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 text-xs font-medium transition border border-amber-500/30"
          >
            🇦🇪 امارات: کشف‌شده‌های ۷ روز اخیر
          </button>

          <button
            onClick={() => applyPreset("PHONE_TARGETS")}
            className="px-3 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 text-xs font-medium transition border border-emerald-500/30"
          >
            📞 بدون وب‌سایت + دارای شماره تماس
          </button>

          <button
            onClick={() => applyPreset("TODAY_YESTERDAY")}
            className="px-3 py-1.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 text-xs font-medium transition border border-cyan-500/30"
          >
            📅 کشف‌شده در ۷ روز اخیر (از هفته پیش)
          </button>
        </div>
      </div>

      {/* Filter Matrix Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-950 border border-slate-800">
        {/* Country */}
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-blue-400" />
            کشور مقصد
          </label>
          <select
            value={countryCode}
            onChange={(e) => setCountryCode(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white text-xs focus:outline-none focus:border-blue-500"
          >
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        {/* Website Status */}
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-amber-400" />
            وضعیت وب‌سایت
          </label>
          <select
            value={websiteFilter}
            onChange={(e) => setWebsiteFilter(e.target.value as any)}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white text-xs focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">همه (دارای وب‌سایت و بدون وب‌سایت)</option>
            <option value="WITHOUT_WEBSITE">🎯 فقط فاقد وب‌سایت (بهترین تارگت‌ها)</option>
            <option value="WITH_WEBSITE">🌐 فقط دارای وب‌سایت رسمی</option>
          </select>
        </div>

        {/* Contact Channels */}
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <Phone className="w-3.5 h-3.5 text-emerald-400" />
            کانال ارتباطی مستقیم
          </label>
          <select
            value={contactFilter}
            onChange={(e) => setContactFilter(e.target.value as any)}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white text-xs focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">همه کسب‌وکارها</option>
            <option value="HAS_INSTAGRAM">📸 فقط دارای لینک اینستاگرام</option>
            <option value="HAS_PHONE">📞 فقط دارای شماره تلفن یا واتساپ</option>
            <option value="HAS_EMAIL">✉️ فقط دارای ایمیل رسمی</option>
            <option value="HAS_ANY_DIRECT_CONTACT">⚡ حداقل یک راه تماس مستقیم</option>
          </select>
        </div>

        {/* Date Range */}
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-purple-400" />
            بازه زمانی کشف
          </label>
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as any)}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white text-xs focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">همه زمان‌ها (کل دیتابیس)</option>
            <option value="TODAY">امروز (کشف‌شده‌های ۲۴ ساعت اخیر)</option>
            <option value="YESTERDAY">دیروز</option>
            <option value="LAST_7_DAYS">از هفته پیش تا الان (۷ روز اخیر)</option>
            <option value="LAST_30_DAYS">۳۰ روز اخیر</option>
            <option value="CUSTOM">بازه تاریخی دلخواه...</option>
          </select>
        </div>

        {/* Custom Date Inputs if CUSTOM is chosen */}
        {dateRange === "CUSTOM" && (
          <>
            <div className="space-y-1">
              <label className="text-xs text-slate-400">از تاریخ:</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-slate-400">تا تاریخ:</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white text-xs"
              />
            </div>
          </>
        )}

        {/* Industry Sector */}
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-cyan-400" />
            رسته و صنف کاری
          </label>
          <select
            value={industryKey}
            onChange={(e) => setIndustryKey(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white text-xs focus:outline-none focus:border-blue-500"
          >
            {INDUSTRIES.map((ind) => (
              <option key={ind.key} value={ind.key}>
                {ind.label}
              </option>
            ))}
          </select>
        </div>

        {/* City Filter */}
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-rose-400" />
            فیلتر بر اساس شهر
          </label>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="مثال: Berlin, Toronto, Dubai..."
            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white text-xs focus:outline-none focus:border-blue-500"
          />
        </div>

        {/* Search Keyword */}
        <div className="space-y-1 lg:col-span-2">
          <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <Search className="w-3.5 h-3.5 text-blue-400" />
            جستجوی متنی (نام کسب‌وکار یا نشانی)
          </label>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="جستجو در نام کسب‌وکار، خیابان یا توضیحات..."
            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white text-xs focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Live Preview Stats & Export Action Bar */}
      <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Count Stats */}
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-400">تعداد یافته‌ها با این فیلتر:</span>
            {loadingPreview ? (
              <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
            ) : (
              <span className="text-lg font-bold text-white font-mono bg-blue-500/10 border border-blue-500/30 px-2.5 py-0.5 rounded-lg text-blue-400">
                {preview?.totalCount?.toLocaleString("fa-IR") ?? "—"} کسب‌وکار
              </span>
            )}
          </div>

          {preview && (
            <div className="hidden sm:flex items-center gap-3 text-[11px] text-slate-400 border-r border-slate-800 pr-3">
              <span className="flex items-center gap-1 text-amber-400">
                <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                فاقد وب‌سایت: {preview.withoutWebsiteCount.toLocaleString("fa-IR")}
              </span>
              <span className="flex items-center gap-1 text-purple-400">
                <span className="w-2 h-2 rounded-full bg-purple-400"></span>
                اینستاگرام: {preview.hasInstagramCount.toLocaleString("fa-IR")}
              </span>
              <span className="flex items-center gap-1 text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                تلفن/واتساپ: {preview.hasPhoneCount.toLocaleString("fa-IR")}
              </span>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3 self-end md:self-center">
          {/* Download CSV button */}
          <button
            onClick={handleDownloadCsv}
            disabled={downloading || (preview?.totalCount === 0)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/20 transition-all disabled:opacity-50"
          >
            {downloading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>دانلود مستقیم فایل اکسل (CSV)</span>
          </button>

          {/* Send to WhatsApp button */}
          <button
            onClick={handleSendToWhatsApp}
            disabled={sendingWhatsApp || (preview?.totalCount === 0)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-lg shadow-blue-600/20 transition-all disabled:opacity-50"
            title="ارسال این فایل استخراج‌شده به شماره +989145120736 در واتساپ"
          >
            {sendingWhatsApp ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span>ارسال به واتساپ (+989145120736)</span>
          </button>
        </div>
      </div>

      {/* Sample Records Table Preview */}
      {preview && preview.sampleRecords.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold text-slate-300">
              پیش‌نمایش ۵ مورد اول منطبق با این فیلترها:
            </span>
            <span>(فرمت استاندارد Excel با تمامی ستون‌های ارتباطی)</span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950">
            <table className="w-full text-right text-xs text-slate-300">
              <thead className="bg-slate-900/80 text-[11px] text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-4 py-2.5 font-medium">نام کسب‌وکار</th>
                  <th className="px-4 py-2.5 font-medium">رسته / صنف</th>
                  <th className="px-4 py-2.5 font-medium">کشور و شهر</th>
                  <th className="px-4 py-2.5 font-medium">وضعیت وب‌سایت</th>
                  <th className="px-4 py-2.5 font-medium">راه‌های تماس</th>
                  <th className="px-4 py-2.5 font-medium">تاریخ کشف</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
                {preview.sampleRecords.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-900/50 transition">
                    <td className="px-4 py-2.5 font-sans font-medium text-white">
                      {item.name}
                    </td>
                    <td className="px-4 py-2.5 font-sans text-slate-400">{item.category}</td>
                    <td className="px-4 py-2.5 font-sans text-slate-300">
                      {item.city}، {item.country}
                    </td>
                    <td className="px-4 py-2.5 font-sans">
                      {item.websiteUrl ? (
                        <span className="text-cyan-400 flex items-center gap-1">
                          <Globe className="w-3 h-3" />
                          دارد
                        </span>
                      ) : (
                        <span className="text-amber-400 font-semibold flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" />
                          فاقد وب‌سایت
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 font-sans">
                      <div className="flex items-center gap-2 text-slate-400">
                        {item.hasPhone && (
                          <span title="دارای تلفن یا واتساپ">
                            <Phone className="w-3.5 h-3.5 text-emerald-400" />
                          </span>
                        )}
                        {item.hasInstagram && (
                          <span title="دارای اینستاگرام">
                            <Instagram className="w-3.5 h-3.5 text-purple-400" />
                          </span>
                        )}
                        {item.hasEmail && (
                          <span title="دارای ایمیل">
                            <Mail className="w-3.5 h-3.5 text-blue-400" />
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-slate-500 font-sans">{item.createdAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

