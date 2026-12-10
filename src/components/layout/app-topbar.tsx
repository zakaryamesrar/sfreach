"use client";

import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, FlaskConical, LogOut } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { createClient } from "@/lib/supabase/client";

const TITLES: Record<string, { title: string; accent?: string }> = {
  "/": { title: "Panoramica", accent: "generale" },
  "/influencers": { title: "Influencer", accent: "da rivedere" },
};

export function AppTopbar({
  email,
  demo,
}: {
  email: string | null;
  demo: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const entry =
    TITLES[pathname] ??
    Object.entries(TITLES).find(([key]) => pathname.startsWith(key))?.[1] ??
    TITLES["/"];

  const initials = (email ?? "SF").slice(0, 2).toUpperCase();

  async function handleSignOut() {
    try {
      await createClient().auth.signOut();
      router.replace("/login");
      router.refresh();
    } catch {
      toast.error("Uscita non riuscita. Riprova.");
    }
  }

  return (
    <header className="pointer-events-none fixed top-0 left-3 right-3 z-30 flex h-14 items-center justify-between gap-2 md:left-[84px] md:right-0 md:h-16 md:gap-3 md:px-4">
      <h1 className="truncate text-[1.35rem] font-bold text-sf-ink md:text-2xl">
        {entry.title}
        {entry.accent && <span className="sf-it"> {entry.accent}</span>}
      </h1>

      <div className="pointer-events-auto flex items-center gap-2">
        {demo && (
          <Badge
            variant="secondary"
            className="sf-glass-strong h-7 gap-1.5 rounded-full border-0 px-3 text-sf-purple-deep"
          >
            <FlaskConical className="size-3.5" />
            Demo
          </Badge>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="sf-glass-strong h-11 gap-2 rounded-full border-0 px-2 pr-3 hover:bg-white/90"
            >
              <Avatar className="size-7">
                <AvatarFallback className="sf-icon-cover text-xs font-semibold text-white">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <span className="hidden max-w-[140px] truncate text-sm font-medium text-sf-ink sm:block">
                {email ?? "Demo Admin"}
              </span>
              <ChevronDown className="size-4 text-sf-mut" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 rounded-3xl border-sf-line p-2">
            <DropdownMenuLabel className="truncate font-normal text-sf-mut">
              {email ?? "Modalità demo — dati locali"}
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-sf-line" />
            <DropdownMenuItem
              onClick={handleSignOut}
              className="gap-2 rounded-2xl text-sf-bad focus:text-sf-bad"
            >
              <LogOut className="size-4" />
              Esci
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
