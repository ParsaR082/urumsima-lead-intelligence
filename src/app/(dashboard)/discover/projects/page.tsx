"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  FolderGit2,
  Sparkles,
  AlertCircle,
  Loader2,
  ArrowLeft,
  Globe,
  Briefcase,
  ExternalLink,
  Code2,
  DollarSign,
  CheckCircle2,
} from "lucide-react";

const PROJECT_SOURCES = [
  {
    key: "PRJ-F04",
    name: "Remotive Remote Software Projects (PRJ-F04)",
    desc: "فید زنده پروژه‌های ریموت و قراردادهای توسعه وب و نرم‌افزار در مقیاس جهانی",
    isRecommended: true,
  },
  {
    key: "PRJ-F05",
    name: "Arbeitnow European Tech Opportunities (PRJ-F05)",
    desc: "پروژه‌ها و قراردادهای فنی شرکت‌های اروپایی و بین‌المللی",
    isRecommended: true,
  },
  {
    key: "PRJ-F02",
    name: "Tenders Electronic Daily - EU TED (PRJ-F02)",
    desc: "پایگاه مناقصات رسمی دولتی و عمومی اتحادیه اروپا و خریدهای فناوری",
    isRecommended: false,
  },
  {
    key: "FIXTURE-PRJ",
    name: "مخزن تستی آفلاین پروژه‌ها (Project Fixture)",
    desc: "داده‌های نمونه قطعی برای تست سریع خط لوله در حالت آفلاین",
    isRecommended: false,
  },
];

const SKILL_TAGS = [
  "Next.js",
  "React",
  "TypeScript",
  "Node.js",
  "Tailwind CSS",
  "Fullstack",
  "Python",
  "GraphQL",
  "PostgreSQL",
  "UI/UX Design",
  "E-Commerce",
  "API Integration",
];

export default function ProjectDiscoveryPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [geographyMode, setGeographyMode] = useState<"WORLDWIDE" | "CUSTOM">("WORLDWIDE");
  const [selectedSources, setSelectedSources] = useState<string[]>(["PRJ-F04", "PRJ-F05"]);
  const [selectedSkills, setSelectedSkills] = useState<string[]>(["Next.js", "React", "TypeScript", "Node.js"]);
  const [customKeyword, setCustomKeyword] = useState("");
  const [budgetMin, setBudgetMin] = useState<number | "">("");
  const [budgetMax, setBudgetMax] = useState<number | "">("");
  const [currency, setCurrency] = useState("EUR");
  const [maxResults, setMaxResults] = useState(50);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Recent project opportunities
  const [recentProjects, setRecentProjects] = useState<any[]>([]);
  const [loadingRecent, setLoadingRecent] = useState(true);

  useEffect(() => {
    fetchRecentProjects();
  }, []);

  async function fetchRecentProjects() {
    setLoadingRecent(true);
    try {
      const res = await fetch("/api/opportunities?type=PROJECT&limit=6&sortBy=createdAt&sortOrder=desc");
      const data = await res.json();
      if (data.success) {
        setRecentProjects(data.opportunities || []);
      }
    } catch {
      // ignore
    } finally {
      setLoadingRecent(false);
    }
  }

  function toggleSource(key: string) {
    if (selectedSources.includes(key)) {
      if (selectedSources.length > 1) {
        setSelectedSources(selectedSources.filter((s) => s !== key));
      }
    } else {
      setSelectedSources([...selectedSources, key]);
    }
  }

  function toggleSkill(skill: string) {
    if (selectedSkills.includes(skill)) {
      setSelectedSkills(selectedSkills.filter((s) => s !== skill));
    } else {
      setSelectedSkills([...selectedSkills, skill]);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const campaignName = name.trim() || `کشف پروژه‌ها - ${selectedSkills.slice(0, 3).join(", ")}`;
    const allKeywords = [...selectedSkills];
    if (customKeyword.trim()) {
      allKeywords.push(customKeyword.trim());
    }

    try {
      const res = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: campaignName,
          discoveryMode: "PROJECT",
          geographyMode,
          countryCode: "GLOBAL",
          countryName: "Worldwide",
          city: "All",
          keywords: allKeywords,
          serviceCategories: selectedSkills,
          providerKeys: selectedSources,
          budgetMin: budgetMin !== "" ? Number(budgetMin) : null,
          budgetMax: budgetMax !== "" ? Number(budgetMax) : null,
          currency,
          maxResults: Number(maxResults),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "خطا در ایجاد کمپین کشف پروژه");
      }

      router.push("/opportunities?type=PROJECT");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-600/10 text-purple-400 border border-purple-500/20">
              <FolderGit2 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                موتور کشف پروژه‌ها و مناقصات (Engine B)
                <span className="text-xs font-mono bg-purple-500/20 text-purple-300 px-2.5 py-0.5 rounded-full border border-purple-500/30">
                  Global Project Intelligence
                </span>
              </h1>
              <p className="text-sm text-slate-400 mt-1">
                کشف پروژه‌های ریموت نرم‌افزاری، درخواست‌های پروپوزال (RFP) و مناقصات اتحادیه اروپا با تطبیق هوشمند پشته فناوری
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/discover"
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition text-sm font-medium border border-slate-700"
          >
            <Briefcase className="w-4 h-4 text-blue-400" />
            <span>جابجایی به کشف کسب‌وکارها (موتور A)</span>
          </Link>
          <Link
            href="/opportunities?type=PROJECT"
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-600 text-white hover:bg-purple-500 transition text-sm font-medium shadow-lg shadow-purple-600/20"
          >
            <span>مشاهده لیست پروژه‌ها</span>
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: Campaign Launcher */}
        <div className="lg:col-span-2 space-y-6">
          <form onSubmit={handleSubmit} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6 shadow-xl">
            <div className="border-b border-slate-800 pb-4">
              <h2 className="text-base font-semibold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-400" />
                تنظیم و اجرای پویش کشف پروژه‌ها
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                منابع داده، مهارت‌های مورد نظر و بودجه را انتخاب کرده و استخراج مستقیم را آغاز کنید.
              </p>
            </div>

            {error && (
              <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-center gap-3">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Campaign Name */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                عنوان کمپین (اختیاری)
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: پروژه‌های بین‌المللی Next.js و React اروپا"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
              />
            </div>

            {/* Geography Mode */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-2">
                محدوده جغرافیایی
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setGeographyMode("WORLDWIDE")}
                  className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-sm font-medium transition ${
                    geographyMode === "WORLDWIDE"
                      ? "bg-purple-600/20 border-purple-500 text-purple-300"
                      : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  <Globe className="w-4 h-4" />
                  <span>سراسر جهان / ریموت (پیش‌فرض)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setGeographyMode("CUSTOM")}
                  className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-sm font-medium transition ${
                    geographyMode === "CUSTOM"
                      ? "bg-purple-600/20 border-purple-500 text-purple-300"
                      : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  <Briefcase className="w-4 h-4" />
                  <span>اتحادیه اروپا و انگلستان</span>
                </button>
              </div>
            </div>

            {/* Target Skills */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-2">
                مهارت‌ها و فناوری‌های هدف (جهت فیلتر و امتیازدهی تناسب)
              </label>
              <div className="flex flex-wrap gap-2">
                {SKILL_TAGS.map((skill) => {
                  const isSelected = selectedSkills.includes(skill);
                  return (
                    <button
                      type="button"
                      key={skill}
                      onClick={() => toggleSkill(skill)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition border ${
                        isSelected
                          ? "bg-purple-600 text-white border-purple-500 shadow-md shadow-purple-600/20"
                          : "bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700 hover:text-white"
                      }`}
                    >
                      {skill}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Keywords & Budget */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  کلمات کلیدی اختصاصی
                </label>
                <input
                  type="text"
                  value={customKeyword}
                  onChange={(e) => setCustomKeyword(e.target.value)}
                  placeholder="مثال: Redesign, Headless, Shopify"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  ارز و حداکثر نتایج
                </label>
                <div className="flex gap-2">
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-1/2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-purple-500"
                  >
                    <option value="EUR">یورو (EUR)</option>
                    <option value="USD">دلار (USD)</option>
                    <option value="GBP">پوند (GBP)</option>
                  </select>
                  <select
                    value={maxResults}
                    onChange={(e) => setMaxResults(Number(e.target.value))}
                    className="w-1/2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-purple-500"
                  >
                    <option value={25}>۲۵ نتیجه</option>
                    <option value={50}>۵۰ نتیجه</option>
                    <option value={100}>۱۰۰ نتیجه</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Sources Selection */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-2">
                منابع داده و فیدهای پروژه (انتخاب حداقل یک مورد)
              </label>
              <div className="space-y-2">
                {PROJECT_SOURCES.map((src) => {
                  const isChecked = selectedSources.includes(src.key);
                  return (
                    <div
                      key={src.key}
                      onClick={() => toggleSource(src.key)}
                      className={`p-3.5 rounded-xl border cursor-pointer transition flex items-start gap-3 ${
                        isChecked
                          ? "bg-purple-950/20 border-purple-500/50"
                          : "bg-slate-950/50 border-slate-800/80 hover:border-slate-700"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {}}
                        className="mt-1 accent-purple-600 rounded"
                      />
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-white">{src.name}</span>
                          {src.isRecommended && (
                            <span className="text-[10px] bg-green-500/20 text-green-400 px-2 py-0.5 rounded font-mono">
                              توصیه شده (زنده)
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">{src.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || selectedSources.length === 0}
              className="w-full bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-medium py-3 rounded-xl flex items-center justify-center gap-2 transition shadow-lg shadow-purple-600/25"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>در حال آماده‌سازی و ارسال به صف پردازش...</span>
                </>
              ) : (
                <>
                  <FolderGit2 className="w-5 h-5" />
                  <span>شروع استخراج و کشف پروژه‌ها</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right Col: Live Project Opportunities Preview */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-green-400" />
              آخرین پروژه‌های کشف شده
            </h2>
            <Link
              href="/opportunities?type=PROJECT"
              className="text-xs text-purple-400 hover:text-purple-300 transition"
            >
              همه ({recentProjects.length})
            </Link>
          </div>

          {loadingRecent ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-slate-500" />
            </div>
          ) : recentProjects.length === 0 ? (
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 text-center text-slate-400 text-xs">
              هنوز پروژه‌ای ثبت نشده است. با دکمه بالا یک جستجو اجرا نمایید.
            </div>
          ) : (
            <div className="space-y-3">
              {recentProjects.map((p) => {
                const prj = p.projectListing;
                return (
                  <div
                    key={p.id}
                    className="p-4 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-medium text-white line-clamp-2 leading-snug">
                        {p.title}
                      </h3>
                      {p.projectFitScore !== null && (
                        <span className="text-xs font-mono font-bold bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded border border-purple-500/30">
                          {p.projectFitScore}%
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 text-xs text-slate-400">
                      <span>{prj?.clientDisplayName || "کارفرمای بین‌المللی"}</span>
                      {prj?.clientLocation && (
                        <span className="text-slate-500">• {prj.clientLocation}</span>
                      )}
                    </div>

                    {Array.isArray(prj?.requiredSkills) && prj.requiredSkills.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {(prj.requiredSkills as string[]).slice(0, 4).map((s: string) => (
                          <span
                            key={s}
                            className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-mono"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                      <span className="text-xs text-slate-400 font-mono">
                        {prj?.budgetMin ? `${prj.budgetMin} ${prj.currency || "EUR"}` : "بودجه توافقی"}
                      </span>
                      <Link
                        href={`/opportunities/${p.id}`}
                        className="text-xs text-purple-400 hover:text-purple-300 flex items-center gap-1 font-medium"
                      >
                        <span>پروپوزال و جزئیات</span>
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

