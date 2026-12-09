import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { isDemoMode } from "@/lib/supabase/config";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppTopbar } from "@/components/layout/app-topbar";

// Strumento interno autenticato: nessun prerender, render per-request.
export const instant = false;

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user && !isDemoMode()) {
    redirect("/login");
  }

  return (
    <div className="relative flex min-h-dvh flex-col">
      <AppSidebar />
      <div className="flex min-h-dvh flex-col pl-[100px] pr-4 pb-4 pt-16">
        <AppTopbar email={user?.email ?? null} demo={isDemoMode()} />
        <main className="flex flex-1 flex-col pb-4">{children}</main>
      </div>
    </div>
  );
}
