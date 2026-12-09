import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

/** Punteggio di valutazione MuseAI. */
export function ScoreChip({ score, className }: { score: number; className?: string }) {
  const tone =
    score >= 80
      ? "sf-btn-primary"
      : score >= 65
        ? "bg-sf-purple-bg text-sf-purple-deep"
        : "bg-muted text-sf-mut";
  return (
    <span
      className={cn(
        "inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-xs font-semibold tabular-nums",
        tone,
        className
      )}
      title={`Punteggio MuseAI: ${score}/100`}
    >
      <Sparkles className={cn("size-3", score >= 80 ? "text-white/80" : "text-sf-purple/70")} />
      {score}
    </span>
  );
}
