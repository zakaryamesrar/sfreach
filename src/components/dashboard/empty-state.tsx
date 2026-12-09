import type { LucideIcon } from "lucide-react";

export function EmptyState({
  icon: Icon,
  title,
  hint,
  children,
}: {
  icon: LucideIcon;
  title: string;
  hint?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="sf-glass flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
      <div className="flex size-14 items-center justify-center rounded-3xl bg-sf-purple-bg text-sf-purple">
        <Icon className="size-7" strokeWidth={1.8} />
      </div>
      <div>
        <p className="font-semibold text-sf-ink">{title}</p>
        {hint && <p className="mt-1 max-w-md text-sm text-sf-mut">{hint}</p>}
      </div>
      {children}
    </div>
  );
}
