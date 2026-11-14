import Link from "next/link";
import prisma from "@/lib/db/prisma";
import { Target, Compass, Clock, CheckCircle2, AlertCircle, RefreshCw, ArrowUpRight } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CampaignsPage() {
  const campaigns = await prisma.campaign.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      industry: true,
      _count: { select: { leads: true } },
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-900">کمپین‌های کشف و استخراج</h1>
          <p className="text-sm text-slate-500 mt-1">
            مشاهده وضعیت پیشرفت، نتایج استخراج و سرنخ‌های متصل به هر کمپین
          </p>
        </div>
        <Link
          href="/discover"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-medium shadow-md shadow-blue-600/20 transition-all self-start sm:self-auto"
        >
          <Compass className="w-4 h-4" />
          <span>کمپین جدید</span>
        </Link>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {campaigns.length === 0 ? (
          <div className="p-12 text-center">
            <Target className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-700 font-medium text-sm">هیچ کمپینی ثبت نشده است.</p>
            <p className="text-slate-400 text-xs mt-1">اولین کمپین خود را برای شناسایی بازار هدف ایجاد کنید.</p>
            <Link
              href="/discover"
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-medium"
            >
              شروع کمپین کشف
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {campaigns.map((camp) => {
              const progress = (camp.progress as any) || {};
              const discovered = progress.discovered || camp._count.leads || 0;
              const total = camp.maxResults || 50;
              const percent = Math.min(Math.round((discovered / total) * 100), 100);

              return (
                <div key={camp.id} className="p-6 hover:bg-slate-50 transition-colors">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-bold text-slate-900 text-base">{camp.name}</span>
                        <StatusBadge status={camp.status} />
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-2">
                        <span className="font-medium text-slate-700">
                          {camp.city}، {camp.countryName}
                        </span>
                        <span>•</span>
                        <span>صنعت: {camp.industry?.name || "عمومی"}</span>
                        <span>•</span>
                        <span>
                          ارائه‌دهندگان: {(camp.providerKeys as string[]).join(", ")}
                        </span>
                        <span>•</span>
                        <span>
                          تاریخ ایجاد: {new Date(camp.createdAt).toLocaleDateString("fa-IR")}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-6">
                      <div className="w-48">
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-500">پیشرفت کشف:</span>
                          <span className="font-bold text-slate-800">
                            {discovered} از {total} ({percent}٪)
                          </span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-600 rounded-full transition-all duration-500"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>

                      <Link
                        href={`/leads?campaignId=${camp.id}`}
                        className="px-4 py-2 bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-600 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors flex-shrink-0"
                      >
                        <span>مشاهده سرنخ‌ها</span>
                        <ArrowUpRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  switch (status) {
    case "COMPLETED":
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3.5 h-3.5" />
          تکمیل شده
        </span>
      );
    case "RUNNING":
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          در حال اجرا
        </span>
      );
    case "QUEUED":
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
          <Clock className="w-3.5 h-3.5" />
          در صف انتظار
        </span>
      );
    case "FAILED":
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-700 border border-red-200">
          <AlertCircle className="w-3.5 h-3.5" />
          خطا
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
          {status}
        </span>
      );
  }
}

