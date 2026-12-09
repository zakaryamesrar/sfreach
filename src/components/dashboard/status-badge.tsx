import { Badge } from "@/components/ui/badge";
import type { ApprovalStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const STATUS_CONFIG: Record<
  ApprovalStatus,
  { label: string; className: string }
> = {
  pending: {
    label: "In attesa",
    className: "bg-sf-warn/10 text-sf-warn border-sf-warn/20",
  },
  accepted: {
    label: "Accettato",
    className: "bg-sf-ok/10 text-sf-ok border-sf-ok/20",
  },
  rejected: {
    label: "Rifiutato",
    className: "bg-sf-bad/10 text-sf-bad border-sf-bad/20",
  },
};

export function StatusBadge({
  status,
  className,
}: {
  status: ApprovalStatus;
  className?: string;
}) {
  const config = STATUS_CONFIG[status];
  return (
    <Badge
      className={cn("rounded-full border font-medium", config.className, className)}
    >
      {config.label}
    </Badge>
  );
}

export function statusLabel(status: ApprovalStatus): string {
  return STATUS_CONFIG[status].label;
}
