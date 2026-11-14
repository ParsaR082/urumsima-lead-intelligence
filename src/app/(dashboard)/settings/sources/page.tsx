"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Database,
  Search,
  CheckCircle2,
  AlertCircle,
  Clock,
  ExternalLink,
  Shield,
  Activity,
  Loader2,
  RefreshCw,
  Server,
  Zap,
} from "lucide-react";

export default function SourcesPage() {
  const [sources, setSources] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [domainFilter, setDomainFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [testingId, setTestingId] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, any>>({});

  const fetchSources = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const url = domainFilter === "ALL" ? "/api/sources" : `/api/sources?domain=${domainFilter}`;
      const res = await fetch(url);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "خطا در دریافت لیست منابع");
      setSources(data.sources || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [domainFilter]);

  useEffect(() => {
    fetchSources();
  }, [fetchSources]);

  async function testSource(id: string) {
    setTestingId(id);
    try {
      const res = await fetch(`/api/sources/${id}/test`, { method: "POST" });
      const data = await res.json();
      setTestResults((prev) => ({ ...prev, [id]: data.result }));
    } catch (err: any) {
      setTestResults((prev) => ({
        ...prev,
        [id]: { status: "ERROR", message: err.message },
      }));
    } finally {
      setTestingId(null);
    }
  }

  const filteredSources = sources.filter((s) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return s.id.toLowerCase().includes(q) || s.displayName.toLowerCase().includes(q);
  });

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Database className="w-7 h-7 text-blue-500" />
            کاتالوگ منابع داده و اتصالات (Source Registry)
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            فهرست ۵۳ منبع کانونی، وضعیت سلامت اتصال، شیوه‌های دسترسی قانونی و پایش نرخ فراخوانی
          </p>
        </div>

        <button
          onClick={fetchSources}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium border border-slate-700 transition"
        >
          <RefreshCw className="w-4 h-4" />
          <span>بروزرسانی وضعیت</span>
        </button>
      </div>

      {/* Filter Tabs & Search */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 w-full md:w-auto">
          {[
            { id: "ALL", label: "همه منابع" },
            { id: "business", label: "کسب‌وکارها (BIZ)" },
            { id: "project", label: "پروژه‌ها و مناقصات (PRJ)" },
            { id: "audit", label: "ممیزی وب (AUD)" },
            { id: "ai", label: "هوش مصنوعی (AI)" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setDomainFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                domainFilter === tab.id
                  ? "bg-blue-600 text-white shadow"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو در شناسه یا نام منبع..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-10 pl-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Sources Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
            <span className="text-xs text-slate-400">در حال دریافت کاتالوگ منابع...</span>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-red-400 text-sm">
            {error}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800 font-medium">
                <tr>
                  <th className="py-3 px-4">شناسه و نام منبع</th>
                  <th className="py-3 px-4">حوزه (Domain)</th>
                  <th className="py-3 px-4">شیوه دسترسی</th>
                  <th className="py-3 px-4">هزینه</th>
                  <th className="py-3 px-4">وضعیت اتصال</th>
                  <th className="py-3 px-4 text-center">عملیات تست</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredSources.map((s) => {
                  const testRes = testResults[s.id];
                  const canTest = [
                    "BIZ-F01",
                    "BIZ-F02",
                    "BIZ-F04",
                    "PRJ-F02",
                    "PRJ-F04",
                    "PRJ-F05",
                    "AUD-F01",
                    "AI-F01",
                  ].includes(s.id);

                  return (
                    <tr key={s.id} className="hover:bg-slate-800/30 transition">
                      <td className="py-3 px-4">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-blue-400">{s.id}</span>
                            <span className="font-medium text-white">{s.displayName}</span>
                          </div>
                          {s.homepageUrl && (
                            <a
                              href={s.homepageUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[11px] text-slate-500 hover:text-slate-300 flex items-center gap-1 ltr text-right font-mono"
                            >
                              <span>{s.homepageUrl}</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <span className="text-slate-300 font-mono">{s.domain}</span>
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-mono font-medium ${
                            s.accessMode === "AVAILABLE_API"
                              ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                              : s.accessMode === "AVAILABLE_FEED"
                              ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                              : s.accessMode === "AVAILABLE_DATASET"
                              ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20"
                              : s.accessMode === "MANUAL_RESEARCH_ONLY"
                              ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                              : "bg-slate-800 text-slate-400"
                          }`}
                        >
                          {s.accessMode}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <span className="text-slate-400 font-mono text-[11px]">{s.costCategory}</span>
                      </td>

                      <td className="py-3 px-4">
                        {testRes ? (
                          <div className="space-y-0.5">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                                testRes.status === "HEALTHY"
                                  ? "bg-emerald-500/20 text-emerald-300"
                                  : testRes.status === "DEGRADED"
                                  ? "bg-amber-500/20 text-amber-300"
                                  : "bg-red-500/20 text-red-300"
                              }`}
                            >
                              {testRes.status === "HEALTHY" ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                              {testRes.status} {testRes.latencyMs ? `(${testRes.latencyMs}ms)` : ""}
                            </span>
                            <p className="text-[11px] text-slate-400 line-clamp-1">{testRes.message}</p>
                          </div>
                        ) : (
                          <span className="text-slate-500 font-mono text-[11px]">-</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-center">
                        {canTest ? (
                          <button
                            onClick={() => testSource(s.id)}
                            disabled={testingId === s.id}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition text-xs font-medium border border-slate-700 disabled:opacity-50"
                          >
                            {testingId === s.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Zap className="w-3.5 h-3.5 text-amber-400" />
                            )}
                            <span>تست پینگ</span>
                          </button>
                        ) : (
                          <span className="text-[10px] text-slate-600">پژوهش دستی</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

