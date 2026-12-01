"use client";

import { useState, useEffect } from "react";
import {
  MessageSquare,
  Sparkles,
  Save,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Phone,
  Send,
  Mail,
  Copy,
  Check,
} from "lucide-react";
import { OutreachSettings } from "@/config/outreach-settings";

export default function OutreachTemplateCard() {
  const [settings, setSettings] = useState<OutreachSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);
  const [copied, setCopied] = useState(false);

  // Form fields
  const [rootTemplateFa, setRootTemplateFa] = useState("");
  const [rootTemplateEn, setRootTemplateEn] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("+989339455473");
  const [telegramUrl, setTelegramUrl] = useState("https://t.me/Urumsimaa");
  const [telegramHandle, setTelegramHandle] = useState("@Urumsimaa");
  const [email, setEmail] = useState("urum.sima.team@gmail.com");

  useEffect(() => {
    fetchSettings();
  }, []);

  async function fetchSettings() {
    setLoading(true);
    try {
      const res = await fetch("/api/settings/outreach-template", { cache: "no-store" });
      const data = await res.json();
      if (data.success && data.settings) {
        setSettings(data.settings);
        setRootTemplateFa(data.settings.rootTemplateFa || "");
        setRootTemplateEn(data.settings.rootTemplateEn || "");
        setWhatsappNumber(data.settings.whatsappNumber || "+989339455473");
        setTelegramUrl(data.settings.telegramUrl || "https://t.me/Urumsimaa");
        setTelegramHandle(data.settings.telegramHandle || "@Urumsimaa");
        setEmail(data.settings.email || "urum.sima.team@gmail.com");
      }
    } catch (err: any) {
      console.error("Failed to load outreach settings:", err);
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/settings/outreach-template", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rootTemplateFa,
          rootTemplateEn,
          whatsappNumber,
          telegramUrl,
          telegramHandle,
          email,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "خطا در ذخیره تنظیمات");
      }
      setSettings(data.settings);
      setMessage({ text: data.message || "تنظیمات متن ریشه با موفقیت ذخیره شد.", type: "success" });
      setTimeout(() => setMessage(null), 5000);
    } catch (err: any) {
      setMessage({ text: err.message, type: "error" });
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    if (!confirm("آیا از بازنشانی متن ریشه و اطلاعات تماس به مقادیر پیش‌فرض اروم‌سیما مطمئن هستید؟")) {
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/settings/outreach-template", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset" }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "خطا در بازنشانی تنظیمات");
      }
      setSettings(data.settings);
      setRootTemplateFa(data.settings.rootTemplateFa);
      setRootTemplateEn(data.settings.rootTemplateEn);
      setWhatsappNumber(data.settings.whatsappNumber);
      setTelegramUrl(data.settings.telegramUrl);
      setTelegramHandle(data.settings.telegramHandle);
      setEmail(data.settings.email);
      setMessage({ text: "تنظیمات به حالت پیش‌فرض بازگردانی شد.", type: "success" });
      setTimeout(() => setMessage(null), 5000);
    } catch (err: any) {
      setMessage({ text: err.message, type: "error" });
    } finally {
      setSaving(false);
    }
  }

  function handleCopyPreview() {
    navigator.clipboard.writeText(rootTemplateFa);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (loading) {
    return (
      <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-center gap-2 text-slate-400">
        <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
        <span className="text-xs">در حال بارگذاری تنظیمات متن ریشه...</span>
      </div>
    );
  }

  return (
    <div id="outreach-template" className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden scroll-mt-6">
      {/* Header */}
      <div className="p-6 border-b border-slate-100 bg-gradient-to-r from-blue-50/60 via-indigo-50/30 to-purple-50/40">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-base text-slate-900">
                  تنظیم متن ریشه پیام‌ها و پروپوزال‌ها (Root Outreach Pitch)
                </h2>
                <span className="text-[10px] bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full font-bold">
                  هسته هوشمند اروم‌سیما
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                سیستم هوش مصنوعی پیام‌های اختصاصی هر کسب‌وکار و آگهی را بر اساس این متن ریشه تولید می‌کند.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleReset}
              disabled={saving}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-medium transition-colors flex items-center gap-1.5"
              title="بازنشانی متن ریشه به حالت کارخانه"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              بازنشانی پیش‌فرض
            </button>

            <button
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-md shadow-blue-500/20 flex items-center gap-1.5 disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              ذخیره تغییرات
            </button>
          </div>
        </div>

        {/* Feedback Message */}
        {message && (
          <div
            className={`mt-4 p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
              message.type === "success"
                ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                : "bg-rose-50 text-rose-800 border border-rose-200"
            }`}
          >
            {message.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600" />
            )}
            <span>{message.text}</span>
          </div>
        )}
      </div>

      <div className="p-6 space-y-6">
        {/* Persian Root Template Textarea */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <span>متن ریشه فارسی (اصلی):</span>
              <span className="text-[10px] text-slate-400 font-normal">
                (پیشنهاد اولیه رایگان، تحویل باکیفیت و دریافت هزینه پس از تأیید نهایی)
              </span>
            </label>
            <button
              onClick={handleCopyPreview}
              className="text-[11px] text-blue-600 hover:text-blue-700 flex items-center gap-1"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
              {copied ? "کپی شد" : "کپی متن"}
            </button>
          </div>

          <textarea
            value={rootTemplateFa}
            onChange={(e) => setRootTemplateFa(e.target.value)}
            rows={4}
            className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 leading-relaxed focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-sans"
            placeholder="متن ریشه پیام را وارد کنید..."
          />
          <p className="text-[11px] text-slate-400">
            💡 این متن شالوده اصلی کلیه پروپوزال‌هاست. سیستم آن را متناسب با صنف، نام برند و نیازهای فنی هر کارفرما بازآفرینی می‌کند.
          </p>
        </div>

        {/* Contact Info Inputs */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
          {/* WhatsApp */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-green-600" />
              شماره واتساپ اروم‌سیما:
            </label>
            <input
              type="text"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              placeholder="+989339455473"
            />
          </div>

          {/* Telegram Link */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Send className="w-3.5 h-3.5 text-sky-500" />
              لینک مستقیم تلگرام:
            </label>
            <input
              type="text"
              value={telegramUrl}
              onChange={(e) => setTelegramUrl(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              placeholder="https://t.me/Urumsimaa"
            />
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-blue-600" />
              ایمیل رسمی اروم‌سیما:
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              placeholder="urum.sima.team@gmail.com"
            />
          </div>
        </div>

        {/* English / Global Template Textarea */}
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <span>متن ریشه بین‌المللی (انگلیسی برای بازارهای خارجی):</span>
          </label>
          <textarea
            value={rootTemplateEn}
            onChange={(e) => setRootTemplateEn(e.target.value)}
            rows={3}
            dir="ltr"
            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 leading-relaxed focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono transition-all"
            placeholder="Enter international root message..."
          />
        </div>
      </div>
    </div>
  );
}
