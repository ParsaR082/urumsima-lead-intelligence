import Link from "next/link";
import prisma from "@/lib/db/prisma";
import { Mail, ArrowUpRight, Copy, CheckCircle2, ShieldCheck, FileText } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function OutreachPage() {
  const drafts = await prisma.outreachDraft.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      lead: {
        select: { id: true, name: true, city: true, countryName: true, websiteUrl: true, isDoNotContact: true },
      },
      opportunity: {
        select: { id: true, title: true, city: true, countryName: true, isDoNotContact: true },
      },
    },
    take: 30,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-900">پیش‌نویس مکاتبات و پروپوزال‌ها (Outreach & Proposals)</h1>
          <p className="text-sm text-slate-500 mt-1">
            پیام‌های مشاوره‌ای و پروپوزال‌های فنی شخصی‌سازی‌شده برای بررسی و ارسال دستی توسط تیم
          </p>
        </div>
        <div className="text-xs bg-amber-50 text-amber-800 px-3 py-1.5 rounded-xl border border-amber-200">
          ⚠️ ارسال خودکار غیرفعال است؛ تمامی مکاتبات نیازمند تایید انسانی و ارسال دستی هستند.
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {drafts.length === 0 ? (
          <div className="p-16 text-center text-slate-400">
            <Mail className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-700 font-medium text-sm">هنوز پیش‌نویسی تولید نشده است.</p>
            <p className="text-slate-400 text-xs mt-1">
              از داخل صفحه هر فرصت می‌توانید بر اساس شواهد ممیزی پیش‌نویس اختصاصی بسازید.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {drafts.map((draft) => {
              const targetName = draft.opportunity?.title || draft.lead?.name || "نامشخص";
              const targetLocation = `${draft.opportunity?.city || draft.lead?.city || ""}، ${draft.opportunity?.countryName || draft.lead?.countryName || ""}`;
              const detailHref = draft.opportunityId ? `/opportunities/${draft.opportunityId}` : `/leads/${draft.leadId || ""}`;

              return (
                <div key={draft.id} className="p-6 hover:bg-slate-50 transition-colors space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <Link href={detailHref} className="font-bold text-slate-900 hover:text-blue-600 text-sm">
                        {targetName}
                      </Link>
                      <span className="text-xs text-slate-400">
                        ({targetLocation})
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 font-mono uppercase text-slate-600">
                        {draft.channel} • {draft.language}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-medium">
                        {draft.status}
                      </span>
                    </div>

                    <Link
                      href={detailHref}
                      className="text-xs text-blue-600 hover:underline flex items-center gap-1 font-semibold"
                    >
                      مشاهده پرونده
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>

                  {draft.subject && (
                    <p className="text-xs font-semibold text-slate-700">
                      موضوع: {draft.subject}
                    </p>
                  )}

                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 text-xs text-slate-600 leading-relaxed font-sans whitespace-pre-wrap max-h-48 overflow-y-auto">
                    {draft.body}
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
