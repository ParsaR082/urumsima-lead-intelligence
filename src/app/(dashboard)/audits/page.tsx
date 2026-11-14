import Link from "next/link";
import prisma from "@/lib/db/prisma";
import { Globe, ArrowUpRight, CheckCircle2, AlertTriangle, ShieldCheck } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AuditsPage() {
  const audits = await prisma.websiteAudit.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      lead: {
        select: { id: true, name: true, city: true, countryName: true, websiteUrl: true },
      },
      opportunity: {
        select: { id: true, title: true, city: true, countryName: true },
      },
    },
    take: 30,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-900">ممیزی‌های فنی وب‌سایت‌ها</h1>
          <p className="text-sm text-slate-500 mt-1">
            بررسی امتیازهای فنی، سرعت بارگذاری، سئو و استخراج نواقص وب‌سایت‌های سرنخ
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {audits.length === 0 ? (
          <div className="p-16 text-center text-slate-400">
            <Globe className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-700 font-medium text-sm">هنوز ممیزی ثبت نشده است.</p>
            <p className="text-slate-400 text-xs mt-1">از طریق پرونده سرنخ‌ها می‌توانید ممیزی زنده اجرا کنید.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-medium">
                <tr>
                  <th className="py-3 px-4">کسب‌وکار / نهاد</th>
                  <th className="py-3 px-4">آدرس وب‌سایت</th>
                  <th className="py-3 px-4">امتیاز فنی</th>
                  <th className="py-3 px-4">امتیاز سئو</th>
                  <th className="py-3 px-4">زمان پاسخ (TTFB)</th>
                  <th className="py-3 px-4">ایرادات شناسایی‌شده</th>
                  <th className="py-3 px-4">تاریخ ممیزی</th>
                  <th className="py-3 px-4 text-left">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {audits.map((audit) => {
                  const findingsCount = ((audit.findings as any[]) || []).length;
                  const targetName = audit.opportunity?.title || audit.lead?.name || "نامشخص";
                  const targetLocation = `${audit.opportunity?.city || audit.lead?.city || ""}، ${audit.opportunity?.countryName || audit.lead?.countryName || ""}`;
                  const detailHref = audit.opportunityId ? `/opportunities/${audit.opportunityId}` : `/leads/${audit.leadId || ""}`;

                  return (
                    <tr key={audit.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4">
                        <Link href={detailHref} className="font-bold text-slate-900 hover:text-blue-600">
                          {targetName}
                        </Link>
                        <span className="text-[11px] text-slate-400 block mt-0.5">
                          {targetLocation}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="font-mono text-slate-700 ltr block truncate max-w-xs">
                          {audit.lead?.websiteUrl || "—"}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        {audit.technicalScore !== null ? `${audit.technicalScore} / ۱۰۰` : "—"}
                      </td>

                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        {audit.seoScore !== null ? `${audit.seoScore} / ۱۰۰` : "—"}
                      </td>

                      <td className="py-3.5 px-4 font-mono text-slate-700">
                        {(audit.metrics as any)?.responseTimeMs ? `${(audit.metrics as any).responseTimeMs}ms` : "—"}
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">
                          {findingsCount} ایراد
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                        {new Date(audit.createdAt).toLocaleDateString("fa-IR")}
                      </td>

                      <td className="py-3.5 px-4 text-left">
                        <Link
                          href={detailHref}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-600 rounded-lg text-xs font-semibold inline-block"
                        >
                          مشاهده گزارش
                        </Link>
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
