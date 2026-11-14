import Link from "next/link";
import prisma from "@/lib/db/prisma";
import {
  Users,
  Target,
  Globe,
  Sparkles,
  AlertTriangle,
  ArrowUpRight,
  Plus,
  CheckCircle2,
  Clock,
  Compass,
  Building2,
  FolderGit2,
  Layers,
  ArrowLeft,
  Database,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  // Query real database metrics for V2 Opportunities
  const [
    totalOpportunities,
    businessCount,
    projectCount,
    highPriorityCount,
    completedAudits,
    totalCampaigns,
    pendingJobs,
    failedJobs,
  ] = await Promise.all([
    prisma.opportunity.count(),
    prisma.opportunity.count({ where: { type: "BUSINESS_LEAD" } }),
    prisma.opportunity.count({ where: { type: "PROJECT_LISTING" } }),
    prisma.opportunity.count({ where: { priority: "HIGH" } }),
    prisma.websiteAudit.count({ where: { status: "COMPLETED" } }),
    prisma.campaign.count(),
    prisma.jobRun.count({ where: { status: "WAITING" } }),
    prisma.jobRun.count({ where: { status: "FAILED" } }),
  ]);

  // Recent Opportunities (Dual-engine)
  const recentOpportunities = await prisma.opportunity.findMany({
    orderBy: { createdAt: "desc" },
    take: 6,
    include: {
      businessLead: true,
      projectListing: true,
    },
  });

  // Recent activities
  const recentActivities = await prisma.activity.findMany({
    orderBy: { createdAt: "desc" },
    take: 6,
  });

  // Distribution by country
  const oppsByCountry = await prisma.opportunity.groupBy({
    by: ["countryName"],
    _count: { id: true },
    orderBy: { _count: { id: "desc" } },
    take: 5,
  });

  return (
    <div className="space-y-6">
      {/* Top Welcome & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-xl">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            سامانه جامع هوش فرصت‌ها (UrumSima Opportunity Intelligence V2)
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            موتور دوگانه شناسایی فرصت‌های ساخت و بهینه‌سازی وب‌سایت برای کسب‌وکارها و کشف مناقصات و پروژه‌های توسعه نرم‌افزار
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/discover"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-medium shadow-md shadow-blue-600/20 transition-all"
          >
            <Building2 className="w-4 h-4" />
            <span>کشف کسب‌وکار (موتور A)</span>
          </Link>
          <Link
            href="/discover/projects"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-sm font-medium shadow-md shadow-purple-600/20 transition-all"
          >
            <FolderGit2 className="w-4 h-4" />
            <span>کشف پروژه‌ها (موتور B)</span>
          </Link>
          <Link
            href="/opportunities"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-sm font-medium border border-slate-700 transition-all"
          >
            <Layers className="w-4 h-4 text-emerald-400" />
            <span>فهرست فرصت‌ها</span>
          </Link>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Opportunities */}
        <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-400">کل فرصت‌های کشف‌شده</p>
            <p className="text-2xl font-bold text-white mt-1 font-mono">{totalOpportunities}</p>
            <span className="text-[11px] text-blue-400 font-medium">پایگاه داده یکپارچه</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-600/10 text-blue-400 border border-blue-500/20 flex items-center justify-center">
            <Layers className="w-6 h-6" />
          </div>
        </div>

        {/* Engine A: Business Leads */}
        <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-400">سرنخ‌های کسب‌وکار (موتور A)</p>
            <p className="text-2xl font-bold text-blue-400 mt-1 font-mono">{businessCount}</p>
            <span className="text-[11px] text-slate-400">نیازمند وب‌سایت یا بازطراحی</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-600/10 text-blue-400 border border-blue-500/20 flex items-center justify-center">
            <Building2 className="w-6 h-6" />
          </div>
        </div>

        {/* Engine B: Project Listings */}
        <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-400">پروژه‌ها و مناقصات (موتور B)</p>
            <p className="text-2xl font-bold text-purple-400 mt-1 font-mono">{projectCount}</p>
            <span className="text-[11px] text-slate-400">قراردادها و RFPهای بین‌المللی</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-purple-600/10 text-purple-400 border border-purple-500/20 flex items-center justify-center">
            <FolderGit2 className="w-6 h-6" />
          </div>
        </div>

        {/* High Priority */}
        <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-400">فرصت‌های با اولویت بالا</p>
            <p className="text-2xl font-bold text-amber-400 mt-1 font-mono">{highPriorityCount}</p>
            <span className="text-[11px] text-emerald-400 font-medium">{completedAudits} ممیزی وب‌سایت</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center">
            <Sparkles className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Main Content Grid: Recent Opportunities & Country Coverage */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Opportunities List (2 Cols) */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h2 className="text-base font-semibold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-blue-400" />
                آخرین فرصت‌های ثبت‌شده در سامانه
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                جدیدترین موارد کشف‌شده از موتورهای A و B
              </p>
            </div>
            <Link
              href="/opportunities"
              className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1 font-medium transition"
            >
              <span>مشاهده همه</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentOpportunities.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              فرصتی برای نمایش وجود ندارد. با کلیک بر روی دکمه‌های بالا اولین پویش کشف را آغاز نمایید.
            </div>
          ) : (
            <div className="divide-y divide-slate-800/80">
              {recentOpportunities.map((opp) => {
                const isBiz = opp.type === "BUSINESS_LEAD";
                const score = opp.scoreOverall;

                return (
                  <div key={opp.id} className="py-3.5 flex items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/opportunities/${opp.id}`}
                          className="font-semibold text-white hover:text-blue-400 text-sm transition"
                        >
                          {opp.title}
                        </Link>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                            isBiz
                              ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                              : "bg-purple-500/10 text-purple-400 border border-purple-500/20"
                          }`}
                        >
                          {isBiz ? "کسب‌وکار" : "پروژه / مناقصه"}
                        </span>
                      </div>
                      <span className="text-xs text-slate-400 block">
                        {opp.city}، {opp.countryName}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      {score !== null && (
                        <span className="text-xs font-mono font-bold px-2 py-1 rounded-lg bg-slate-800 text-slate-300">
                          {score}%
                        </span>
                      )}
                      <Link
                        href={`/opportunities/${opp.id}`}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs transition font-medium"
                      >
                        پرونده
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Col: Country Distribution & System Status (1 Col) */}
        <div className="space-y-6">
          {/* Country Distribution */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2 pb-3 border-b border-slate-800">
              <Globe className="w-4 h-4 text-emerald-400" />
              توزیع جغرافیایی فرصت‌ها
            </h2>
            <div className="space-y-2.5">
              {oppsByCountry.map((c) => (
                <div key={c.countryName} className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">{c.countryName}</span>
                  <span className="font-mono text-slate-400 bg-slate-800 px-2 py-0.5 rounded">
                    {c._count.id} مورد
                  </span>
                </div>
              ))}
              {oppsByCountry.length === 0 && (
                <p className="text-xs text-slate-500 text-center py-4">داده‌ای ثبت نشده است.</p>
              )}
            </div>
          </div>

          {/* System & Queue Health */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm space-y-3">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2 pb-3 border-b border-slate-800">
              <Database className="w-4 h-4 text-blue-400" />
              وضعیت صف‌ها و منابع داده
            </h2>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">پایگاه داده PostgreSQL 18:</span>
                <span className="text-emerald-400 font-mono">متصل (Active)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">صف پس‌زمینه Redis 8:</span>
                <span className="text-emerald-400 font-mono">فعال (BullMQ)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">موتور ممیزی Playwright:</span>
                <span className="text-emerald-400 font-mono">Chromium v1254</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">وظایف در صف انتظار:</span>
                <span className="text-slate-200 font-mono">{pendingJobs}</span>
              </div>
            </div>
            <div className="pt-2">
              <Link
                href="/settings/sources"
                className="w-full text-center block text-xs text-blue-400 hover:text-blue-300 transition py-1.5 rounded-lg bg-slate-800"
              >
                مشاهده کاتالوگ ۵۳ منبع داده
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
