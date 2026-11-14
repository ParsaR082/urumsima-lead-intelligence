"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SessionUser } from "@/lib/auth/session";
import { LogOut, Bell, ShieldCheck, Terminal } from "lucide-react";

export default function HeaderBar({ user }: { user: SessionUser }) {
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between sticky top-0 z-20">
      <div className="flex items-center gap-3">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
          پایگاه محلی متصل (PostgreSQL 18 + Redis 8)
        </span>
      </div>

      <div className="flex items-center gap-4">
        <button
          onClick={handleLogout}
          disabled={loggingOut}
          title="خروج از حساب کاربری"
          className="flex items-center gap-2 text-xs font-medium text-slate-600 hover:text-red-600 px-3 py-1.5 rounded-lg hover:bg-slate-100 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>خروج</span>
        </button>
      </div>
    </header>
  );
}

