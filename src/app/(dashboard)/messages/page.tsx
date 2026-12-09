"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  MessageSquare,
  Search,
  RefreshCw,
  ExternalLink,
  Copy,
  Check,
  Send,
  Mail,
  Phone,
  CheckCheck,
  Building2,
  Globe,
  Bell,
  Sparkles,
  ArrowUpRight,
  ShieldCheck,
  Filter,
} from "lucide-react";
import { ConversationItem, ConversationCountryOption } from "@/app/api/conversations/route";

export default function MessagesMessengerPage() {
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [availableCountries, setAvailableCountries] = useState<ConversationCountryOption[]>([]);
  const [selectedCountry, setSelectedCountry] = useState<string>("ALL");
  const [stats, setStats] = useState({
    total: 0,
    sent: 0,
    replied: 0,
    whatsapp: 0,
    email: 0,
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"all" | "replied" | "whatsapp" | "email" | "draft">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date>(new Date());
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Fetch conversations
  async function loadConversations(tab = activeTab) {
    try {
      setLoading(true);
      const res = await fetch(`/api/conversations?tab=${tab}`);
      const data = await res.json();
      if (data.success) {
        setConversations(data.conversations || []);
        if (Array.isArray(data.countries)) {
          setAvailableCountries(data.countries);
          if (selectedCountry !== "ALL" && !data.countries.some((c: ConversationCountryOption) => c.code === selectedCountry)) {
            setSelectedCountry("ALL");
          }
        }
        if (data.stats) setStats(data.stats);
        setLastRefreshedAt(new Date());

        // Auto select first conversation if none selected
        if (!selectedId && data.conversations?.length > 0) {
          setSelectedId(data.conversations[0].id);
        }
      }
    } catch (err) {
      console.error("Failed to load conversations:", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadConversations(activeTab);
  }, [activeTab]);

  // Periodic auto-refresh every 20 seconds
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      loadConversations(activeTab);
    }, 20000);
    return () => clearInterval(interval);
  }, [autoRefresh, activeTab]);

  const iranCount = useMemo(
    () => availableCountries.find((c) => c.code === "IR")?.count || 0,
    [availableCountries]
  );

  // Filter conversations by country and search query
  const filteredConversations = useMemo(() => {
    let list = conversations;
    if (selectedCountry !== "ALL") {
      list = list.filter((c) => c.countryCode === selectedCountry);
    }
    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase();
    return list.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.recipient.toLowerCase().includes(q) ||
        c.sourceMeta.name.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q) ||
        c.countryName.toLowerCase().includes(q) ||
        c.body.toLowerCase().includes(q) ||
        (c.subject && c.subject.toLowerCase().includes(q)) ||
        c.replies.some((r) => r.text.toLowerCase().includes(q))
    );
  }, [conversations, selectedCountry, searchQuery]);

  const activeConversation = useMemo(() => {
    if (!selectedId) return filteredConversations[0] || null;
    return filteredConversations.find((c) => c.id === selectedId) || filteredConversations[0] || null;
  }, [selectedId, filteredConversations]);

  function copyToClipboard(text: string, key: string) {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  async function handleToggleSeen(draftId: string) {
    try {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draftId, action: "toggle_seen" }),
      });
      const data = await res.json();
      if (data.success) {
        setConversations((prev) =>
          prev.map((c) => (c.id === draftId ? { ...c, isSeen: data.isSeen } : c))
        );
      }
    } catch (err) {
      console.error("Failed to toggle seen status:", err);
    }
  }

  function formatDate(isoString: string): string {
    try {
      const date = new Date(isoString);
      return date.toLocaleDateString("fa-IR", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return isoString;
    }
  }

  return (
    <div className="space-y-4 max-w-[1600px] mx-auto">
      {/* Top Header & Stats Summary */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
                  مرکز پیام‌ها و گفتگوها (Messenger)
                  <span className="text-xs font-normal text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">
                    رصد مکاتبات تیم اروم‌سیما
                  </span>
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  مشاهده متن دقیق پیام‌های ارسالی به کارفرمایان، منبع و لینک آگهی و پاسخ‌های دریافتی
                </p>
              </div>
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {/* Total Sent */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 flex items-center gap-2">
              <Send className="w-4 h-4 text-blue-600" />
              <div>
                <div className="text-[10px] text-slate-500 font-medium">کل پیام‌های ارسالی</div>
                <div className="text-sm font-bold text-slate-800">{stats.sent.toLocaleString("fa-IR")}</div>
              </div>
            </div>

            {/* Replied Highlight */}
            <div className="bg-emerald-50 border border-emerald-300 rounded-xl px-3 py-1.5 flex items-center gap-2 relative overflow-hidden">
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping" />
              <Bell className="w-4 h-4 text-emerald-600" />
              <div>
                <div className="text-[10px] text-emerald-800 font-semibold flex items-center gap-1">
                  پاسخ‌های دریافتی
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                </div>
                <div className="text-sm font-extrabold text-emerald-900">{stats.replied.toLocaleString("fa-IR")}</div>
              </div>
            </div>

            {/* WhatsApp Sent */}
            <div className="bg-green-50 border border-green-200 rounded-xl px-3 py-1.5 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-green-600" />
              <div>
                <div className="text-[10px] text-green-700 font-medium">واتساپ</div>
                <div className="text-sm font-bold text-green-800">{stats.whatsapp.toLocaleString("fa-IR")}</div>
              </div>
            </div>

            {/* Email Sent */}
            <div className="bg-sky-50 border border-sky-200 rounded-xl px-3 py-1.5 flex items-center gap-2">
              <Mail className="w-4 h-4 text-sky-600" />
              <div>
                <div className="text-[10px] text-sky-700 font-medium">ایمیل</div>
                <div className="text-sm font-bold text-sky-800">{stats.email.toLocaleString("fa-IR")}</div>
              </div>
            </div>

            {/* Link to Root Template Settings */}
            <Link
              href="/settings#outreach-template"
              className="px-3 py-2 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 transition-colors flex items-center gap-1.5 text-xs font-semibold"
              title="مشاهده و تغییر متن ریشه پیام‌ها و پروپوزال‌های اروم‌سیما"
            >
              <Sparkles className="w-4 h-4 text-purple-600" />
              <span>تنظیم متن ریشه</span>
            </Link>

            {/* Refresh Button */}
            <button
              onClick={() => loadConversations(activeTab)}
              disabled={loading}
              title="به‌روزرسانی پیام‌ها"
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors flex items-center gap-1 text-xs"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-blue-600" : ""}`} />
              <span className="hidden sm:inline text-[11px] text-slate-500">
                {lastRefreshedAt.toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" })}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Two-Pane Messenger Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-[calc(100vh-210px)] min-h-[620px]">
        {/* Right Sidebar: Conversation Threads List (4 cols) */}
        <div className="lg:col-span-5 xl:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
          {/* Search & Filter Header */}
          <div className="p-3 border-b border-slate-100 space-y-2.5 bg-slate-50/50">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="جستجو در مخاطب، متن، منبع آگهی..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-3 pr-9 py-2 bg-white rounded-xl border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            {/* Dedicated Iran Quick Button + Dynamic Country Filter */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSelectedCountry((prev) => (prev === "IR" ? "ALL" : "IR"))}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap border ${
                  selectedCountry === "IR"
                    ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                    : "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                }`}
                title="نمایش فقط پیام‌های ارسال‌شده به کسب‌وکارها و آگهی‌های ایرانی"
              >
                <span>🇮🇷</span>
                <span>فقط ایرانی‌ها ({iranCount.toLocaleString("fa-IR")})</span>
              </button>

              <div className="relative flex-1">
                <Globe className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <select
                  value={selectedCountry}
                  onChange={(e) => setSelectedCountry(e.target.value)}
                  className="w-full pl-3 pr-8 py-1.5 bg-white rounded-xl border border-slate-200 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer"
                  aria-label="فیلتر بر اساس کشور"
                >
                  <option value="ALL">
                    همه کشورها ({conversations.length.toLocaleString("fa-IR")})
                  </option>
                  {availableCountries.map((country) => (
                    <option key={country.code} value={country.code}>
                      {country.flag} {country.name} ({country.count.toLocaleString("fa-IR")})
                    </option>
                  ))}
                </select>
              </div>
              {selectedCountry !== "ALL" && (
                <button
                  onClick={() => setSelectedCountry("ALL")}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-200/70 hover:bg-slate-200 text-[11px] font-medium text-slate-700 transition-colors whitespace-nowrap"
                  title="نمایش همه کشورها"
                >
                  همه
                </button>
              )}
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1 overflow-x-auto pb-1 text-xs">
              <button
                onClick={() => setActiveTab("all")}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  activeTab === "all"
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-200/60"
                }`}
              >
                همه ارسالی‌ها ({stats.sent})
              </button>

              <button
                onClick={() => setActiveTab("replied")}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                  activeTab === "replied"
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "text-emerald-700 bg-emerald-50 hover:bg-emerald-100"
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                پاسخ‌داده‌شده ({stats.replied})
              </button>

              <button
                onClick={() => setActiveTab("whatsapp")}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  activeTab === "whatsapp"
                    ? "bg-green-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-200/60"
                }`}
              >
                واتساپ ({stats.whatsapp})
              </button>

              <button
                onClick={() => setActiveTab("email")}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  activeTab === "email"
                    ? "bg-sky-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-200/60"
                }`}
              >
                ایمیل ({stats.email})
              </button>

              <button
                onClick={() => setActiveTab("draft")}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  activeTab === "draft"
                    ? "bg-amber-600 text-white shadow-sm"
                    : "text-slate-500 hover:bg-slate-200/60"
                }`}
              >
                پیش‌نویس‌ها
              </button>
            </div>
          </div>

          {/* Conversations Scroll Area */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {filteredConversations.length === 0 ? (
              <div className="p-8 text-center text-slate-400 space-y-2">
                <MessageSquare className="w-8 h-8 mx-auto text-slate-300" />
                <p className="text-xs">هیچ پیامی در این دسته‌بندی یافت نشد.</p>
              </div>
            ) : (
              filteredConversations.map((item) => {
                const isSelected = activeConversation?.id === item.id;
                const isReplied = item.hasReply;

                return (
                  <button
                    key={item.id}
                    onClick={() => setSelectedId(item.id)}
                    className={`w-full text-right p-3.5 transition-all flex items-start gap-3 relative ${
                      isSelected
                        ? "bg-blue-50/80 border-r-4 border-r-blue-600"
                        : isReplied
                        ? "bg-emerald-50/30 hover:bg-emerald-50/60 border-r-4 border-r-emerald-500"
                        : "hover:bg-slate-50"
                    }`}
                  >
                    {/* Platform Flag & Avatar */}
                    <div className="relative flex-shrink-0">
                      <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-base shadow-sm">
                        {item.sourceMeta.flag}
                      </div>
                      {/* Channel Icon Overlay */}
                      <span
                        className={`absolute -bottom-1 -left-1 w-4 h-4 rounded-full flex items-center justify-center text-[9px] shadow-sm ${
                          item.channel === "WHATSAPP"
                            ? "bg-green-600 text-white"
                            : "bg-blue-600 text-white"
                        }`}
                      >
                        {item.channel === "WHATSAPP" ? "💬" : "✉️"}
                      </span>
                    </div>

                    {/* Content preview */}
                    <div className="flex-1 min-w-0">
                      {/* Top line: Name + Time */}
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-xs text-slate-900 truncate">
                          {item.title}
                        </span>
                        <span className="text-[10px] text-slate-400 flex-shrink-0 font-sans">
                          {formatDate(item.sentAt)}
                        </span>
                      </div>

                      {/* Source badge line */}
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-[10px] font-medium text-slate-600 truncate">
                          {item.sourceMeta.name}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="text-[10px] text-slate-400 truncate">
                          {item.location}
                        </span>
                      </div>

                      {/* Message preview snippet */}
                      <p className="text-[11px] text-slate-500 line-clamp-1 mt-1 leading-relaxed">
                        {isReplied && item.replies[0]
                          ? `💬 پاسخ: ${item.replies[0].text}`
                          : item.body}
                      </p>

                      {/* Status Badges */}
                      <div className="flex items-center gap-1.5 mt-2">
                        {isReplied ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                            پاسخ دریافت شد
                          </span>
                        ) : item.isSeen ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200" title="پیام توسط مشتری دیده شده است (دو تیک آبی)">
                            <CheckCheck className="w-3.5 h-3.5 text-blue-600" />
                            دیده‌شده
                          </span>
                        ) : item.status === "SENT_MANUALLY" ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md" title="پیام با موفقیت ارسال شد اما هنوز دیده نشده است (تک تیک)">
                            <Check className="w-3.5 h-3.5 text-slate-400" />
                            ارسال شده
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                            پیش‌نویس
                          </span>
                        )}

                        <span className="text-[10px] text-slate-400 font-mono">
                          {item.recipient}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Left Column: Active Chat Thread (8 cols) */}
        <div className="lg:col-span-7 xl:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
          {!activeConversation ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400 space-y-3">
              <div className="w-16 h-16 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-300">
                <MessageSquare className="w-8 h-8" />
              </div>
              <h3 className="font-bold text-sm text-slate-700">یک گفتگو را برای مشاهده انتخاب کنید</h3>
              <p className="text-xs text-slate-400 max-w-sm">
                از لیست سمت راست، یکی از مکاتبات ارسالی یا پاسخ‌های دریافتی را انتخاب کنید تا جزئیات کامل و منبع آگهی نمایش داده شود.
              </p>
            </div>
          ) : (
            <>
              {/* Active Chat Header */}
              <div className="p-4 border-b border-slate-200/80 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                {/* Contact Identity & Source Info */}
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-xl shadow-xs">
                    {activeConversation.sourceMeta.flag}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-bold text-sm sm:text-base text-slate-900 leading-snug">
                        {activeConversation.title}
                      </h2>
                      {activeConversation.hasReply && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                          پاسخ جدید
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-0.5">
                      <span className="font-medium text-slate-700 flex items-center gap-1">
                        منبع آگهی: {activeConversation.sourceMeta.name}
                      </span>
                      <span>•</span>
                      <span>{activeConversation.location}</span>
                      <span>•</span>
                      <span className="font-mono text-slate-600 font-medium">
                        {activeConversation.recipient}
                      </span>
                    </div>
                  </div>
                </div>

                {/* External Action Links */}
                <div className="flex items-center gap-2 flex-wrap">
                  {/* Canonical URL to original listing */}
                  {activeConversation.canonicalUrl && (
                    <a
                      href={activeConversation.canonicalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-colors flex items-center gap-1.5"
                    >
                      <Globe className="w-3.5 h-3.5" />
                      مشاهده آگهی اصلی
                      <ArrowUpRight className="w-3 h-3" />
                    </a>
                  )}

                  {/* CRM Record Link */}
                  {activeConversation.opportunityId && (
                    <Link
                      href={`/opportunities/${activeConversation.opportunityId}`}
                      className="px-3 py-1.5 rounded-xl text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors flex items-center gap-1"
                    >
                      پرونده CRM
                      <ArrowUpRight className="w-3 h-3" />
                    </Link>
                  )}

                  {/* Toggle Seen Status Button */}
                  <button
                    onClick={() => handleToggleSeen(activeConversation.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 border shadow-2xs ${
                      activeConversation.isSeen
                        ? "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100"
                        : "bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200"
                    }`}
                    title="تغییر وضعیت دیده شدن توسط مشتری (یک تیک / دو تیک)"
                  >
                    {activeConversation.isSeen ? (
                      <>
                        <CheckCheck className="w-3.5 h-3.5 text-blue-600" />
                        <span>دیده‌شده (دو تیک)</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5 text-slate-400" />
                        <span>علامت‌گذاری به عنوان دیده‌شده</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Alert Notification Banner if Client Replied */}
              {activeConversation.hasReply && (
                <div className="bg-gradient-to-r from-emerald-600 via-emerald-700 to-teal-700 text-white p-3.5 px-5 flex items-center justify-between gap-3 shadow-inner">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0 backdrop-blur-xs">
                      <Bell className="w-4 h-4 text-white animate-bounce" />
                    </div>
                    <div>
                      <div className="font-bold text-xs sm:text-sm">
                        🎉 کارفرما به پیام تیم اروم‌سیما پاسخ داده است!
                      </div>
                      <div className="text-[11px] text-emerald-100 mt-0.5">
                        متن پاسخ دریافتی در پیام‌های زیر قابل مشاهده است. سیستم پیام‌رسانی خودکار متوقف شده تا بتوانید مذاکره و قرارداد را پیش ببرید.
                      </div>
                    </div>
                  </div>

                  {activeConversation.channel === "WHATSAPP" ? (
                    <a
                      href={`https://wa.me/${activeConversation.recipient.replace(/[^0-9]/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white text-emerald-800 hover:bg-emerald-50 transition-all flex items-center gap-1.5 flex-shrink-0 shadow-sm"
                    >
                      چت در واتساپ وب
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <a
                      href={`mailto:${activeConversation.recipient}`}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white text-emerald-800 hover:bg-emerald-50 transition-all flex items-center gap-1.5 flex-shrink-0 shadow-sm"
                    >
                      ارسال ایمیل
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              )}

              {/* Messenger Chat Body (Wallpaper background) */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-slate-50/70">
                {/* Date Chip */}
                <div className="text-center my-2">
                  <span className="px-3 py-1 rounded-full bg-slate-200/80 text-[11px] font-medium text-slate-600 shadow-2xs">
                    مکاتبه انجام‌شده در {formatDate(activeConversation.sentAt)}
                  </span>
                </div>

                {/* 1. Outgoing Message Bubble (Sent by UrumSima Team) */}
                <div className="flex flex-col items-start max-w-2xl">
                  {/* Bubble Container */}
                  <div className="bg-white border border-slate-200 rounded-2xl rounded-tr-xs p-4 sm:p-5 shadow-sm space-y-2.5 w-full">
                    {/* Header: Sender Identity */}
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-lg bg-blue-600 text-white font-bold text-xs flex items-center justify-center">
                          U
                        </div>
                        <span className="font-bold text-xs text-slate-900">
                          تیم اروم‌سیما (UrumSima Team)
                        </span>
                        <span className="text-[10px] text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md font-medium">
                          {activeConversation.channel === "WHATSAPP" ? "ارسال با واتساپ" : "ارسال با ایمیل"}
                        </span>
                      </div>

                      <button
                        onClick={() => copyToClipboard(activeConversation.body, "sent-body")}
                        className="text-xs text-slate-400 hover:text-slate-600 flex items-center gap-1 p-1 rounded-md hover:bg-slate-100 transition-colors"
                        title="کپی متن پیام ارسالی"
                      >
                        {copiedKey === "sent-body" ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span className="text-[10px] text-emerald-600 font-medium">کپی شد</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span className="text-[10px]">کپی</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Email Subject if present */}
                    {activeConversation.subject && (
                      <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-100">
                        <div className="text-[10px] text-slate-400 font-medium">موضوع ایمیل:</div>
                        <div className="text-xs font-bold text-slate-800 mt-0.5">
                          {activeConversation.subject}
                        </div>
                      </div>
                    )}

                    {/* Message Body Content */}
                    <div className="text-xs sm:text-[13px] text-slate-700 leading-relaxed font-sans whitespace-pre-wrap select-text">
                      {activeConversation.body}
                    </div>

                    {/* Footer: Timestamp & Delivery checkmarks */}
                    <div className="flex items-center justify-end gap-1.5 pt-1 text-[10px]">
                      <span className="text-slate-400">{formatDate(activeConversation.sentAt)}</span>
                      {activeConversation.isSeen ? (
                        <span className="inline-flex items-center gap-1 text-blue-600 font-semibold" title="مشتری پیام را دیده است (دو تیک آبی)">
                          <CheckCheck className="w-3.5 h-3.5" />
                          <span>دیده‌شده</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-slate-400 font-medium" title="پیام با موفقیت ارسال شد اما هنوز توسط مشتری دیده نشده است (تک تیک)">
                          <Check className="w-3.5 h-3.5" />
                          <span>ارسال شده</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* 2. Incoming Client Replies (if any) */}
                {activeConversation.replies.map((reply, idx) => (
                  <div key={reply.id || idx} className="flex flex-col items-end max-w-2xl ml-auto">
                    {/* Incoming Bubble Container */}
                    <div className="bg-emerald-50/90 border border-emerald-300 rounded-2xl rounded-tl-xs p-4 sm:p-5 shadow-sm space-y-2.5 w-full">
                      {/* Header: Client Identity */}
                      <div className="flex items-center justify-between border-b border-emerald-200/80 pb-2">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-lg bg-emerald-600 text-white font-bold text-xs flex items-center justify-center">
                            👤
                          </div>
                          <span className="font-bold text-xs text-emerald-950">
                            پاسخ کارفرما ({reply.fromName || "کارفرما"})
                          </span>
                          <span className="text-[10px] text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md font-semibold">
                            دریافتی
                          </span>
                        </div>

                        <button
                          onClick={() => copyToClipboard(reply.text, `reply-${reply.id}`)}
                          className="text-xs text-emerald-700 hover:text-emerald-900 flex items-center gap-1 p-1 rounded-md hover:bg-emerald-100/60 transition-colors"
                          title="کپی پاسخ کارفرما"
                        >
                          {copiedKey === `reply-${reply.id}` ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-700" />
                              <span className="text-[10px] font-medium">کپی شد</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span className="text-[10px]">کپی پاسخ</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Reply Text Content */}
                      <div className="text-xs sm:text-[13px] text-emerald-950 leading-relaxed font-sans whitespace-pre-wrap select-text font-medium">
                        {reply.text}
                      </div>

                      {/* Footer: Received Timestamp */}
                      <div className="flex items-center justify-end gap-1.5 pt-1 text-[10px] text-emerald-700 font-sans">
                        <span>زمان دریافت: {formatDate(reply.receivedAt)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Chat Bottom Footer: Transparency & Operations Note */}
              <div className="p-3 px-5 border-t border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>
                    این صفحه صرفاً جهت نمایش متن کامل پیام‌ها و پاسخ‌های کارفرمایان است. هویت فرستنده: <strong>تیم اروم‌سیما</strong>.
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {activeConversation.channel === "WHATSAPP" ? (
                    <a
                      href={`https://wa.me/${activeConversation.recipient.replace(/[^0-9]/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-green-600 text-white hover:bg-green-700 transition-colors flex items-center gap-1.5"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      باز کردن چت در واتساپ
                    </a>
                  ) : (
                    <a
                      href={`mailto:${activeConversation.recipient}`}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors flex items-center gap-1.5"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      پاسخ از طریق ایمیل
                    </a>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

