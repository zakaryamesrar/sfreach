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
    <div className="flex h-dvh flex-col overflow-hidden">
      <AppSidebar />
      <div className="flex h-full min-h-0 flex-1 flex-col px-3 pb-24 pt-14 md:pl-[100px] md:pr-4 md:pb-4 md:pt-16">
        <AppTopbar email={user?.email ?? null} demo={isDemoMode()} />
        {/* Il contenuto scorre qui dentro: nulla passa mai sotto il titolo fisso. */}
        <main className="flex min-h-0 flex-1 flex-col overflow-y-auto pb-4">
          {children}
        </main>
      </div>
    </div>
  );
}
