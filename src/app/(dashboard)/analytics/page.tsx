import prisma from "@/lib/db/prisma";
import { BarChart3, PieChart, Users, Globe, Target, Sparkles } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  const totalLeads = await prisma.lead.count();

  // Country distribution
  const byCountry = await prisma.lead.groupBy({
    by: ["countryName"],
    _count: { id: true },
    orderBy: { _count: { id: "desc" } },
    take: 8,
  });

  // Industry distribution
  const byIndustry = await prisma.lead.groupBy({
    by: ["industryId"],
    _count: { id: true },
    orderBy: { _count: { id: "desc" } },
    take: 8,
  });

  // Load industry names
  const industries = await prisma.industry.findMany({
    where: { id: { in: byIndustry.map((i) => i.industryId).filter(Boolean) as string[] } },
  });
  const industryMap = new Map(industries.map((ind) => [ind.id, ind.name]));

  // Status distribution
  const byStatus = await prisma.lead.groupBy({
    by: ["leadStatus"],
    _count: { id: true },
  });

  // Website presence
  const withWebsite = await prisma.lead.count({ where: { websiteUrl: { not: null } } });
  const withoutWebsite = totalLeads - withWebsite;

  // Opportunity tiers
  const highPriority = await prisma.lead.count({ where: { opportunityScore: { gte: 75 } } });
  const mediumPriority = await prisma.lead.count({ where: { opportunityScore: { gte: 50, lt: 75 } } });
  const lowPriority = await prisma.lead.count({ where: { opportunityScore: { lt: 50 } } });

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">آمار و تحلیل‌های بازار هدف</h1>
        <p className="text-sm text-slate-500 mt-1">
          گزارش تحلیلی بر پایه داده‌های واقعی ذخیره‌شده در پایگاه داده محلی PostgreSQL
        </p>
      </div>

      {totalLeads === 0 ? (
        <div className="bg-white p-16 rounded-2xl border border-slate-200 text-center text-slate-400">
          <BarChart3 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-700 font-medium text-sm">داده‌ای برای تحلیل وجود ندارد.</p>
          <p className="text-slate-400 text-xs mt-1">پس از ایجاد کمپین و کشف سرنخ‌ها، نمودارها فعال خواهند شد.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Countries Chart */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Globe className="w-4 h-4 text-blue-600" />
              <span>توزیع سرنخ‌ها بر اساس کشور مقصد</span>
            </h2>
            <div className="space-y-3">
              {byCountry.map((c) => {
                const count = c._count.id;
                const percent = Math.round((count / totalLeads) * 100);
                return (
                  <div key={c.countryName} className="space-y-1 text-xs">
                    <div className="flex justify-between font-medium">
                      <span className="text-slate-800">{c.countryName}</span>
                      <span className="text-slate-500 font-mono">
                        {count} مورد ({percent}٪)
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-600 rounded-full" style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Industry Distribution */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Target className="w-4 h-4 text-emerald-600" />
              <span>توزیع بر اساس رسته و صنعت</span>
            </h2>
            <div className="space-y-3">
              {byIndustry.map((ind) => {
                const count = ind._count.id;
                const name = (ind.industryId ? industryMap.get(ind.industryId) : "سایر / عمومی") || "سایر";
                const percent = Math.round((count / totalLeads) * 100);
                return (
                  <div key={ind.industryId || "other"} className="space-y-1 text-xs">
                    <div className="flex justify-between font-medium">
                      <span className="text-slate-800 truncate max-w-xs">{name}</span>
                      <span className="text-slate-500 font-mono">
                        {count} مورد ({percent}٪)
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Opportunity Tier Breakdown */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-600" />
              <span>دسته‌بندی پتانسیل فرصت (Opportunity Tiers)</span>
            </h2>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100">
                <span className="text-xs text-emerald-800 font-semibold block">اولویت بالا (۷۵+)</span>
                <span className="text-2xl font-bold text-emerald-700 mt-1 block">{highPriority}</span>
                <span className="text-[10px] text-emerald-600">
                  {Math.round((highPriority / totalLeads) * 100)}٪
                </span>
              </div>
              <div className="p-4 rounded-xl bg-blue-50 border border-blue-100">
                <span className="text-xs text-blue-800 font-semibold block">اولویت متوسط (۵۰-۷۴)</span>
                <span className="text-2xl font-bold text-blue-700 mt-1 block">{mediumPriority}</span>
                <span className="text-[10px] text-blue-600">
                  {Math.round((mediumPriority / totalLeads) * 100)}٪
                </span>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-xs text-slate-600 font-semibold block">اولویت پایین (&lt;۵۰)</span>
                <span className="text-2xl font-bold text-slate-700 mt-1 block">{lowPriority}</span>
                <span className="text-[10px] text-slate-500">
                  {Math.round((lowPriority / totalLeads) * 100)}٪
                </span>
              </div>
            </div>
          </div>

          {/* Website Presence Ratio */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Users className="w-4 h-4 text-amber-600" />
              <span>وضعیت حضور آنلاین (Website Ratio)</span>
            </h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                <span className="font-medium text-slate-800">دارای وب‌سایت فعال (فرصت بازطراحی/ارتقا):</span>
                <span className="font-bold font-mono text-blue-600">
                  {withWebsite} ({Math.round((withWebsite / totalLeads) * 100)}٪)
                </span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-amber-50/60 border border-amber-100 text-xs">
                <span className="font-medium text-amber-900">فاقد وب‌سایت (فرصت ساخت وب‌سایت جدید):</span>
                <span className="font-bold font-mono text-amber-700">
                  {withoutWebsite} ({Math.round((withoutWebsite / totalLeads) * 100)}٪)
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

