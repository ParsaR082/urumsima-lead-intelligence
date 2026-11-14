import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import SidebarNav from "@/components/layout/sidebar-nav";
import HeaderBar from "@/components/layout/header-bar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Sidebar */}
      <SidebarNav user={user} />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pr-64">
        <HeaderBar user={user} />
        <main className="flex-1 p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}

