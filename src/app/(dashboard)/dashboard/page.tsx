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
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  // Query real database metrics
  const totalLeads = await prisma.lead.count();
  const newLeads = await prisma.lead.count({ where: { leadStatus: "NEW" } });
  const qualifiedLeads = await prisma.lead.count({ where: { leadStatus: "QUALIFIED" } });
  const highPriorityLeads = await prisma.lead.count({ where: { leadStatus: "HIGH_PRIORITY" } });
  const noWebsiteLeads = await prisma.lead.count({ where: { websiteStatus: "NO_WEBSITE_FOUND" } });
  const completedAudits = await prisma.websiteAudit.count({ where: { status: "COMPLETED" } });
  const totalCampaigns = await prisma.campaign.count();
  const pendingJobs = await prisma.jobRun.count({ where: { status: "WAITING" } });
  const failedJobs = await prisma.jobRun.count({ where: { status: "FAILED" } });

  // Recent leads
  const recentLeads = await prisma.lead.findMany({
    orderBy: { createdAt: "desc" },
    take: 5,
    include: { industry: true },
  });

  // Recent activities
  const recentActivities = await prisma.activity.findMany({
    orderBy: { createdAt: "desc" },
    take: 6,
  });

  // Distribution by country
  const leadsByCountry = await prisma.lead.groupBy({
    by: ["countryName"],
    _count: { id: true },
    orderBy: { _count: { id: "desc" } },
    take: 5,
  });

  // Distribution by status
  const leadsByStatus = await prisma.lead.groupBy({
    by: ["leadStatus"],
    _count: { id: true },
  });

  return (
    <div className="space-y-6">
      {/* Top Welcome & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">سامانه هوشمند کشف سرنخ اوروم‌سیما</h1>
          <p className="text-sm text-slate-500 mt-1">
            شناسایی فرصت‌های طراحی و بازطراحی وب‌سایت برای بازارهای آلمان، امارات، فرانسه و اروپا
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/discover"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-medium shadow-md shadow-blue-600/20 transition-all"
          >
            <Compass className="w-4 h-4" />
            <span>شروع کشف سرنخ جدید</span>
          </Link>
          <Link
            href="/leads"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-medium transition-all"
          >
            <Users className="w-4 h-4" />
            <span>مشاهده همه سرنخ‌ها</span>
          </Link>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Leads */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">کل سرنخ‌های ثبت‌شده</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{totalLeads}</p>
            <span className="text-[11px] text-blue-600 font-medium">{newLeads} مورد جدید</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
        </div>

        {/* High Priority Opportunities */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">فرصت‌های با اولویت بالا</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{highPriorityLeads}</p>
            <span className="text-[11px] text-emerald-700 font-medium">امتیاز فرصت ۷۵+</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Sparkles className="w-6 h-6" />
          </div>
        </div>

        {/* Leads Without Website */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">کسب‌وکارهای بدون وب‌سایت</p>
            <p className="text-2xl font-bold text-amber-600 mt-1">{noWebsiteLeads}</p>
            <span className="text-[11px] text-amber-700 font-medium">فرصت طراحی وب‌سایت اولیه</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Globe className="w-6 h-6" />
          </div>
        </div>

        {/* Audits & Campaigns */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">ممیزی‌های انجام‌شده</p>
            <p className="text-2xl font-bold text-purple-600 mt-1">{completedAudits}</p>
            <span className="text-[11px] text-purple-700 font-medium">{totalCampaigns} کمپین فعال</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <Target className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Main Grid: Recent Leads & Activity Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Leads (2 cols) */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-bold text-slate-900 text-base">آخرین سرنخ‌های کشف‌شده</h2>
            <Link href="/leads" className="text-xs font-medium text-blue-600 hover:text-blue-700 flex items-center gap-1">
              مشاهده همه
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex-1 divide-y divide-slate-100">
            {recentLeads.length === 0 ? (
              <div className="p-12 text-center">
                <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-600 font-medium text-sm">هنوز سرنخی ثبت نشده است.</p>
                <p className="text-slate-400 text-xs mt-1">با ایجاد یک کمپین کشف یا وارد کردن فایل CSV شروع کنید.</p>
                <Link
                  href="/discover"
                  className="mt-4 inline-flex items-center gap-2 px-3.5 py-2 bg-blue-600 text-white rounded-xl text-xs font-medium"
                >
                  <Plus className="w-4 h-4" />
                  شروع اولین کمپین کشف
                </Link>
              </div>
            ) : (
              recentLeads.map((lead) => (
                <div key={lead.id} className="p-4 hover:bg-slate-50 transition-colors flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Link href={`/leads/${lead.id}`} className="font-semibold text-slate-900 hover:text-blue-600 text-sm truncate">
                        {lead.name}
                      </Link>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
                        {lead.city}، {lead.countryName}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                      <span>{lead.industry?.name || "صنعت عمومی"}</span>
                      {lead.websiteUrl ? (
                        <span className="text-blue-600 ltr truncate max-w-xs">{lead.websiteUrl}</span>
                      ) : (
                        <span className="text-amber-600 font-medium">فاقد وب‌سایت</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 flex-shrink-0">
                    <div className="text-left">
                      <div className="flex items-center gap-1 justify-end">
                        <span className="text-xs font-bold text-slate-900">{lead.opportunityScore ?? "—"}</span>
                        <span className="text-[10px] text-slate-400">/ ۱۰۰</span>
                      </div>
                      <span className="text-[10px] text-slate-400 block">امتیاز فرصت</span>
                    </div>

                    <Link
                      href={`/leads/${lead.id}`}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-600 text-xs font-medium transition-colors"
                    >
                      بررسی
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Activity & Health Status (1 col) */}
        <div className="space-y-6">
          {/* Activity Feed */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <h2 className="font-bold text-slate-900 text-base mb-4">گزارش آخرین فعالیت‌ها</h2>
            <div className="space-y-3.5">
              {recentActivities.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4">فعالیتی ثبت نشده است.</p>
              ) : (
                recentActivities.map((act) => (
                  <div key={act.id} className="flex items-start gap-3 text-xs">
                    <div className="w-2 h-2 rounded-full bg-blue-500 mt-1.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-slate-800 leading-relaxed">{act.description}</p>
                      <span className="text-[10px] text-slate-400 mt-0.5 block">
                        {new Date(act.createdAt).toLocaleTimeString("fa-IR")}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Quick Engine Status */}
          <div className="bg-slate-900 text-white rounded-2xl p-5 shadow-sm">
            <h3 className="font-bold text-sm mb-3 flex items-center justify-between">
              <span>وضعیت سرویس‌های محلی</span>
              <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded font-mono">
                ONLINE
              </span>
            </h3>
            <div className="space-y-2.5 text-xs text-slate-300">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">پایگاه داده PostgreSQL:</span>
                <span className="font-mono text-emerald-400">v18 (port 5432)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">صف پردازش Redis:</span>
                <span className="font-mono text-emerald-400">v8.10 (port 6379)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">موتور مرورگر Playwright:</span>
                <span className="font-mono text-emerald-400">Chromium v1254</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">صف‌های در انتظار:</span>
                <span className="font-mono text-blue-400">{pendingJobs} وظیفه</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

