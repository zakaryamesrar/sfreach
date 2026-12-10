"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Users } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Panoramica", icon: LayoutDashboard },
  { href: "/influencers", label: "Influencer", icon: Users },
] as const;

export function AppSidebar() {
  const pathname = usePathname();

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <aside
      className={cn(
        "sf-sidebar-surface fixed z-40 flex items-center",
        // Mobile: barra di navigazione in basso, a portata del pollice
        "bottom-2 left-2 right-2 h-16 flex-row justify-start gap-1 rounded-[24px] px-2",
        // Desktop: colonna verticale flottante a sinistra
        "md:bottom-4 md:left-4 md:top-4 md:right-auto md:h-auto md:w-[68px] md:flex-col md:justify-start md:gap-0 md:rounded-[34px] md:px-0 md:py-4"
      )}
    >
      <Link
        href="/"
        aria-label="SFReach — Panoramica"
        className="flex size-10 shrink-0 items-center justify-center rounded-full transition-transform duration-200 hover:scale-105 active:scale-95 md:mb-6 md:size-[46px]"
      >
        <Image
          src="/logo-white.svg"
          alt="Short Friend"
          width={34}
          height={30}
          className="size-8 object-contain md:size-9"
          priority
        />
      </Link>

      <nav
        className="flex flex-1 flex-row items-center justify-evenly gap-1 md:flex-none md:flex-col md:justify-start md:gap-1.5"
        aria-label="Navigazione principale"
      >
        {NAV_ITEMS.map((item) => {
          const active = isActive(item.href);
          const Icon = item.icon;
          return (
            <Tooltip key={item.href}>
              <TooltipTrigger asChild>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex flex-col items-center justify-center gap-0.5 rounded-2xl px-4 py-1.5 transition-all duration-200 ease-[var(--ease-sf)]",
                    "md:size-11 md:flex-row md:gap-0 md:rounded-full md:px-0 md:py-0",
                    active
                      ? "bg-white/10 text-white"
                      : "text-white/45 hover:bg-white/5 hover:text-white/80",
                    // Indicatore attivo: puntino viola sopra (mobile) / a sinistra (desktop)
                    active &&
                      "after:absolute after:-top-[3px] after:left-1/2 after:h-1 after:w-1 after:-translate-x-1/2 after:rounded-full after:bg-sf-purple after:content-['']",
                    active &&
                      "md:after:-left-[5px] md:after:top-1/2 md:after:-translate-x-0 md:after:-translate-y-1/2"
                  )}
                >
                  <Icon className="size-[18px] md:size-[19px]" strokeWidth={active ? 2.4 : 2} />
                  <span className="text-[0.65rem] font-medium leading-none md:hidden">
                    {item.label}
                  </span>
                  <span className="sr-only md:hidden">{item.label}</span>
                </Link>
              </TooltipTrigger>
              <TooltipContent
                side="right"
                className="hidden border-white/10 bg-sf-black text-white md:block"
              >
                {item.label}
              </TooltipContent>
            </Tooltip>
          );
        })}
      </nav>
    </aside>
  );
}
