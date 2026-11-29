"use client";

import { useState, useEffect } from "react";
import OutreachTemplateCard from "@/components/settings/outreach-template-card";
import {
  Settings,
  Database,
  Layers,
  Sparkles,
  Compass,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  RefreshCw,
  Terminal,
  ShieldCheck,
} from "lucide-react";

export default function SettingsPage() {
  const [testingTarget, setTestingTarget] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, any>>({});
  const [jobs, setJobs] = useState<any[]>([]);
  const [jobsLoading, setJobsLoading] = useState(true);

  useEffect(() => {
    fetchJobs();
  }, []);

  async function fetchJobs() {
    setJobsLoading(true);
    try {
      const res = await fetch("/api/jobs");
      const data = await res.json();
      if (res.ok) setJobs(data.jobs || []);
    } finally {
      setJobsLoading(false);
    }
  }

  async function runIntegrationTest(target: string) {
    setTestingTarget(target);
    try {
      const res = await fetch("/api/integrations/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target }),
      });
      const data = await res.json();
      setTestResults((prev) => ({ ...prev, [target]: data }));
    } catch (err: any) {
      setTestResults((prev) => ({
        ...prev,
        [target]: { success: false, message: err.message },
      }));
    } finally {
      setTestingTarget(null);
    }
  }

  async function handleRetryJob(jobRunId: string) {
    await fetch("/api/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobRunId }),
    });
    fetchJobs();
  }

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">تنظیمات و وضعیت سلامت سرویس‌ها</h1>
        <p className="text-sm text-slate-500 mt-1">
          مدیریت یکپارچه‌سازی‌ها، بررسی سلامت سرورهای محلی و صف‌های پردازش پس‌زمینه
        </p>
      </div>

      {/* Root Outreach Template Configuration */}
      <OutreachTemplateCard />

      {/* Services Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* PostgreSQL Database */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-sm text-slate-900">پایگاه داده PostgreSQL 18</h2>
                <p className="text-xs text-slate-400 font-mono">localhost:5432 / urumsima_leads</p>
              </div>
            </div>
            <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-semibold border border-emerald-200">
              متصل (Active)
            </span>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            پایگاه داده رابطه‌ای محلی برای ذخیره‌سازی سرنخ‌ها، نتایج ممیزی، پیش‌نویس‌ها و اصالت داده‌ها (Provenance).
          </p>
        </div>

        {/* Redis & BullMQ */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-red-50 text-red-600">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-sm text-slate-900">صف پردازش پس‌زمینه Redis 8</h2>
                <p className="text-xs text-slate-400 font-mono">localhost:6379 / BullMQ</p>
              </div>
            </div>
            <button
              onClick={() => runIntegrationTest("redis")}
              disabled={testingTarget === "redis"}
              className="text-xs text-blue-600 hover:underline font-semibold flex items-center gap-1"
            >
              {testingTarget === "redis" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "تست پینگ"}
            </button>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            مدیریت وظایف ناهمگام، صف استخراج داده، صف ممیزی با کرومیوم و صف تحلیل‌های سنگین بدون بلاک کردن UI.
          </p>

          {testResults.redis && (
            <div
              className={`p-3 rounded-xl text-xs font-mono ltr ${
                testResults.redis.success ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"
              }`}
            >
              {testResults.redis.message}
            </div>
          )}
        </div>

        {/* OpenStreetMap Nominatim */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-teal-50 text-teal-600">
                <Compass className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-sm text-slate-900">موتور کاوش جغرافیایی OpenStreetMap Nominatim</h2>
                <p className="text-xs text-slate-400 font-mono">https://nominatim.openstreetmap.org/search</p>
              </div>
            </div>
            <button
              onClick={() => runIntegrationTest("nominatim")}
              disabled={testingTarget === "nominatim"}
              className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1"
            >
              {testingTarget === "nominatim" ? <Loader2 className="w-3 h-3 animate-spin" /> : "تست اتصال"}
            </button>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            موتور اولیه و پرسرعت کاوش اصناف و نقاط تجاری با آدرس‌های تفصیلی و شبکه توزیع محتوای جهانی Fastly CDN.
          </p>

          {testResults.nominatim && (
            <div
              className={`p-3 rounded-xl text-xs ${
                testResults.nominatim.success
                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                  : "bg-red-50 text-red-800 border border-red-200"
              }`}
            >
              <p className="font-medium">{testResults.nominatim.message}</p>
              {testResults.nominatim.latencyMs && (
                <span className="text-[10px] text-slate-500 font-mono block mt-1">
                  تاخیر پاسخ: {testResults.nominatim.latencyMs}ms
                </span>
              )}
            </div>
          )}
        </div>

        {/* OpenStreetMap / Overpass */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                <Compass className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-sm text-slate-900">مفسر تگ‌های مکانی OpenStreetMap Overpass QL</h2>
                <p className="text-xs text-slate-400 font-mono">مفسرهای پشتیبان: overpass.osm.ch / overpass-api.de</p>
              </div>
            </div>
            <button
              onClick={() => runIntegrationTest("overpass")}
              disabled={testingTarget === "overpass"}
              className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1"
            >
              {testingTarget === "overpass" ? <Loader2 className="w-3 h-3 animate-spin" /> : "تست اتصال"}
            </button>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            موتور ثانویه و تخصصی پرس‌وجوی برچسب‌های مکانی؛ در صورت عدم پاسخگویی سرورهای عمومی، سیستم به طور خودکار به Nominatim فال‌بک می‌کند.
          </p>

          {testResults.overpass && (
            <div
              className={`p-3 rounded-xl text-xs ${
                testResults.overpass.success
                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                  : "bg-red-50 text-red-800 border border-red-200"
              }`}
            >
              <p className="font-medium">{testResults.overpass.message}</p>
              {testResults.overpass.latencyMs && (
                <span className="text-[10px] text-slate-500 font-mono block mt-1">
                  تاخیر پاسخ: {testResults.overpass.latencyMs}ms
                </span>
              )}
            </div>
          )}
        </div>

        {/* Gemini AI Integration */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-purple-50 text-purple-600">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-sm text-slate-900">هوش مصنوعی Google Gemini</h2>
                <p className="text-xs text-slate-400 font-mono">@google/genai (gemini-3.8-flash)</p>
              </div>
            </div>
            <button
              onClick={() => runIntegrationTest("gemini")}
              disabled={testingTarget === "gemini"}
              className="px-3 py-1 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1"
            >
              {testingTarget === "gemini" ? <Loader2 className="w-3 h-3 animate-spin" /> : "تست دود (Smoke Test)"}
            </button>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            برای فعال‌سازی یا تغییر کلید، مقدار <code className="bg-slate-100 px-1 py-0.5 rounded font-mono">GEMINI_API_KEY</code> را در فایل <code className="bg-slate-100 px-1 py-0.5 rounded font-mono">.env</code> قرار داده و سرویس را ری‌استارت نمایید.
          </p>

          {testResults.gemini && (
            <div
              className={`p-3 rounded-xl text-xs ${
                testResults.gemini.success
                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                  : testResults.gemini.skipped
                  ? "bg-amber-50 text-amber-800 border border-amber-200"
                  : "bg-red-50 text-red-800 border border-red-200"
              }`}
            >
              <p className="font-medium">{testResults.gemini.message}</p>
            </div>
          )}
        </div>
      </div>

      {/* Background Jobs Monitor */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Terminal className="w-5 h-5 text-slate-700" />
            <h2 className="font-bold text-sm text-slate-900">مانیتورینگ وظایف پس‌زمینه (Background Jobs)</h2>
          </div>
          <button
            onClick={fetchJobs}
            className="text-xs text-blue-600 hover:underline flex items-center gap-1 font-semibold"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            به‌روزرسانی
          </button>
        </div>

        {jobsLoading ? (
          <div className="p-8 text-center text-slate-400 text-xs">در حال بارگذاری لیست وظایف...</div>
        ) : jobs.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs">وظیفه‌ای در تاریخچه ثبت نشده است.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <tr>
                  <th className="py-2.5 px-3">نوع وظیفه</th>
                  <th className="py-2.5 px-3">صف</th>
                  <th className="py-2.5 px-3">وضعیت</th>
                  <th className="py-2.5 px-3">پیشرفت</th>
                  <th className="py-2.5 px-3">تاریخ ثبت</th>
                  <th className="py-2.5 px-3 text-left">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {jobs.map((job) => (
                  <tr key={job.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-mono text-slate-900">{job.jobType}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-500">{job.queueName}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          job.status === "COMPLETED"
                            ? "bg-emerald-50 text-emerald-700"
                            : job.status === "FAILED"
                            ? "bg-red-50 text-red-700"
                            : "bg-blue-50 text-blue-700"
                        }`}
                      >
                        {job.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono">{job.progress}٪</td>
                    <td className="py-2.5 px-3 text-slate-500">
                      {new Date(job.createdAt).toLocaleTimeString("fa-IR")}
                    </td>
                    <td className="py-2.5 px-3 text-left">
                      {job.status === "FAILED" && (
                        <button
                          onClick={() => handleRetryJob(job.id)}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 rounded text-xs text-slate-700 font-medium"
                        >
                          تلاش مجدد
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Backup and Restore Guide */}
      <div className="bg-slate-900 text-slate-200 rounded-2xl p-6 space-y-3 text-xs">
        <h3 className="font-bold text-white text-sm flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>پشتیبان‌گیری و بازگردانی پایگاه داده محلی (Backup & Restore)</span>
        </h3>
        <p className="text-slate-400 leading-relaxed">
          برای تهیه پشتیبان کامل از اطلاعات سرنخ‌ها و ممیزی‌ها در محیط ویندوز پاورشل (PowerShell)، دستور زیر را اجرا کنید:
        </p>
        <pre className="p-3 bg-slate-950 rounded-xl font-mono text-[11px] text-emerald-400 ltr overflow-x-auto">
          {`& 'C:\\Program Files\\PostgreSQL\\18\\bin\\pg_dump.exe' -h 127.0.0.1 -p 5432 -U postgres -F c -b -v -f 'urumsima_backup.dump' urumsima_leads`}
        </pre>
        <p className="text-slate-400 leading-relaxed">
          جهت بازگردانی فایل پشتیبان:
        </p>
        <pre className="p-3 bg-slate-950 rounded-xl font-mono text-[11px] text-emerald-400 ltr overflow-x-auto">
          {`& 'C:\\Program Files\\PostgreSQL\\18\\bin\\pg_restore.exe' -h 127.0.0.1 -p 5432 -U postgres -d urumsima_leads -v 'urumsima_backup.dump'`}
        </pre>
      </div>
    </div>
  );
}

