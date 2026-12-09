import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  tone?: "default" | "ok" | "warn" | "bad";
}) {
  return (
    <div className="sf-glass sf-lift flex items-center gap-4 p-5">
      <div
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-2xl",
          tone === "default" && "sf-icon-cover text-white",
          tone === "ok" && "bg-sf-ok/12 text-sf-ok",
          tone === "warn" && "bg-sf-warn/12 text-sf-warn",
          tone === "bad" && "bg-sf-bad/12 text-sf-bad"
        )}
      >
        <Icon className="size-5" strokeWidth={2.2} />
      </div>
      <div className="min-w-0">
        <div className="truncate text-[0.8rem] font-medium text-sf-mut">{label}</div>
        <div className="text-2xl font-bold leading-tight tabular-nums text-sf-ink">
          {value}
        </div>
      </div>
    </div>
  );
}
