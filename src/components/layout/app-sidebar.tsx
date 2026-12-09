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
        "sf-sidebar-surface fixed left-4 top-4 bottom-4 z-40 flex w-[68px] flex-col items-center gap-0 rounded-[34px] py-4"
      )}
    >
      <Link
        href="/"
        aria-label="SFReach — Panoramica"
        className="mb-6 flex size-[46px] shrink-0 items-center justify-center rounded-full transition-transform duration-200 hover:scale-105 active:scale-95"
      >
        <Image src="/logo-white.svg" alt="Short Friend" width={38} height={33} className="size-9 object-contain" />
      </Link>

      <nav className="flex flex-col items-center gap-1.5" aria-label="Navigazione principale">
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
                    "group relative flex size-11 items-center justify-center rounded-full transition-all duration-200 ease-[var(--ease-sf)]",
                    active
                      ? "bg-white/10 text-white"
                      : "text-white/45 hover:bg-white/5 hover:text-white/80",
                    active &&
                      "after:absolute after:-left-[5px] after:bottom-1/2 after:h-1 after:w-1 after:translate-y-1/2 after:rounded-full after:bg-sf-purple after:content-['']"
                  )}
                >
                  <Icon className="size-[19px]" strokeWidth={active ? 2.4 : 2} />
                  <span className="sr-only">{item.label}</span>
                </Link>
              </TooltipTrigger>
              <TooltipContent
                side="right"
                className="border-white/10 bg-sf-black text-white"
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
