"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Building2,
  FolderGit2,
  Layers,
  Globe,
  FileText,
  MessageSquare,
  BarChart3,
  Database,
  Settings,
} from "lucide-react";
import { SessionUser } from "@/lib/auth/session";

const NAV_ITEMS = [
  { href: "/dashboard", label: "نمای کلی داشبورد", icon: LayoutDashboard },
  { href: "/discover", label: "کشف کسب‌وکارها (موتور A)", icon: Building2 },
  { href: "/discover/projects", label: "کشف پروژه‌ها و مناقصات (موتور B)", icon: FolderGit2 },
  { href: "/opportunities", label: "فرصت‌های یکپارچه (CRM)", icon: Layers },
  { href: "/audits", label: "ممیزی وب‌سایت‌ها", icon: Globe },
  { href: "/outreach", label: "مکاتبات و پروپوزال‌ها", icon: FileText },
  { href: "/messages", label: "پیام‌ها و پاسخ‌ها (Messenger)", icon: MessageSquare },
  { href: "/analytics", label: "آمار و تحلیل داده‌ها", icon: BarChart3 },
  { href: "/settings/sources", label: "منابع داده و اتصالات", icon: Database },
  { href: "/settings", label: "تنظیمات سیستم", icon: Settings },
];

export default function SidebarNav({ user }: { user: SessionUser }) {
  const pathname = usePathname();

  return (
    <aside className="w-64 bg-slate-900 border-l border-slate-800 flex flex-col fixed inset-y-0 right-0 z-30">
      {/* Brand Header */}
      <div className="h-16 px-6 flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-blue-500/20">
            U
          </div>
          <div>
            <span className="text-white font-bold text-base block leading-tight">اروم‌سیما</span>
            <span className="text-slate-400 text-xs block">Opportunity Intelligence</span>
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                  : "text-slate-400 hover:text-white hover:bg-slate-800/60"
              }`}
            >
              <Icon className="w-5 h-5 flex-shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* User Info & Footer */}
      <div className="p-4 border-t border-slate-800">
        <div className="flex items-center gap-3 px-2 py-2 rounded-xl bg-slate-800/40">
          <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-white text-xs font-semibold">
            {user.name.slice(0, 1)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-white truncate">{user.name}</p>
            <p className="text-[10px] text-slate-400 truncate ltr">{user.email}</p>
          </div>
          <span className="text-[10px] bg-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded font-mono">
            {user.role}
          </span>
        </div>
      </div>
    </aside>
  );
}
