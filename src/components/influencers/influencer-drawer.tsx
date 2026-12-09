"use client";

import {
  Check,
  ExternalLink,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Undo2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { PlatformIcon, PLATFORM_LABELS } from "@/components/dashboard/platform-icon";
import { ScoreChip } from "@/components/dashboard/score-chip";
import { StatusBadge, statusLabel } from "@/components/dashboard/status-badge";
import { UserAvatar } from "@/components/dashboard/user-avatar";
import { formatCompact, formatEngagement, formatNumber } from "@/lib/format";
import type { ApprovalStatus, InfluencerWithEvaluation } from "@/lib/types";

interface InfluencerDrawerProps {
  influencer: InfluencerWithEvaluation | null;
  busy: boolean;
  onOpenChange: (open: boolean) => void;
  onStatusChange: (influencer: InfluencerWithEvaluation, next: ApprovalStatus) => void;
}

export function InfluencerDrawer({
  influencer,
  busy,
  onOpenChange,
  onStatusChange,
}: InfluencerDrawerProps) {
  return (
    <Sheet open={influencer !== null} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="sf-glass w-full gap-0 rounded-none border-l border-white/60 sm:max-w-md md:sm:max-w-[480px]"
      >
        {influencer && (
          <>
            <SheetHeader className="gap-3 p-5 pb-4">
              <div className="flex items-start gap-4">
                <UserAvatar
                  username={influencer.username}
                  src={influencer.profile_picture}
                  className="size-14 border-2 border-white/80 shadow-md"
                />
                <div className="min-w-0 flex-1">
                  <SheetTitle className="truncate text-lg font-bold text-sf-ink">
                    @{influencer.username}
                  </SheetTitle>
                  <SheetDescription className="mt-0.5 flex items-center gap-1.5 text-sf-mut">
                    <PlatformIcon platform={influencer.platform} className="size-3.5" />
                    {PLATFORM_LABELS[influencer.platform]} · {influencer.niche}
                  </SheetDescription>
                </div>
                {influencer.evaluation && (
                  <ScoreChip score={influencer.evaluation.score} className="shrink-0" />
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <StatusBadge status={influencer.approval_status} />
                <Button
                  asChild
                  variant="ghost"
                  size="sm"
                  className="h-7 gap-1.5 rounded-full px-3 text-xs text-sf-purple hover:text-sf-purple-deep"
                >
                  <a href={influencer.profile_url} target="_blank" rel="noopener noreferrer">
                    <PlatformIcon platform={influencer.platform} className="size-3" />
                    Apri profilo
                    <ExternalLink className="size-3" />
                  </a>
                </Button>
              </div>
            </SheetHeader>

            <div className="flex-1 overflow-y-auto px-5 pb-4">
              {/* Statistiche */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-3xl bg-white/70 p-3.5">
                  <p className="text-xs font-medium text-sf-mut">Follower</p>
                  <p className="text-xl font-bold tabular-nums text-sf-ink">
                    {formatNumber(influencer.followers)}
                  </p>
                  <p className="text-[0.7rem] text-sf-mut2">
                    {formatCompact(influencer.followers)}
                  </p>
                </div>
                <div className="rounded-3xl bg-white/70 p-3.5">
                  <p className="text-xs font-medium text-sf-mut">Engagement</p>
                  <p className="text-xl font-bold tabular-nums text-sf-ink">
                    {formatEngagement(influencer.engagement_rate)}
                  </p>
                  <p className="text-[0.7rem] text-sf-mut2">tasso medio</p>
                </div>
              </div>

              {/* Contenuti */}
              {influencer.content_description && (
                <section className="mt-4">
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-sf-mut2">
                    Contenuti
                  </h4>
                  <p className="mt-1.5 text-sm leading-relaxed text-sf-ink/90">
                    {influencer.content_description}
                  </p>
                </section>
              )}

              <Separator className="my-4 bg-sf-line" />

              {/* Valutazione MuseAI */}
              {influencer.evaluation ? (
                <section className="rounded-3xl border border-sf-purple/15 bg-sf-purple-bg/50 p-4">
                  <h4 className="flex items-center gap-1.5 text-sm font-bold text-sf-purple-deep">
                    <Sparkles className="size-4" />
                    Valutato da MuseAI
                  </h4>

                  <div className="mt-3 flex items-center gap-3">
                    <div className="sf-btn-primary flex size-12 items-center justify-center rounded-full text-lg font-bold tabular-nums text-white">
                      {influencer.evaluation.score}
                    </div>
                    <p className="flex-1 text-sm leading-snug text-sf-ink/85">
                      {influencer.evaluation.evaluation_summary}
                    </p>
                  </div>

                  {influencer.evaluation.relevance_reason && (
                    <p className="mt-3 rounded-2xl bg-white/60 p-3 text-[0.82rem] leading-relaxed text-sf-mut">
                      <strong className="font-semibold text-sf-ink">Rilevanza: </strong>
                      {influencer.evaluation.relevance_reason}
                    </p>
                  )}

                  {(influencer.evaluation.strengths?.length ||
                    influencer.evaluation.weaknesses?.length) && (
                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {influencer.evaluation.strengths?.length ? (
                        <div className="rounded-2xl bg-white/60 p-3">
                          <p className="mb-1.5 text-xs font-semibold text-sf-ok">
                            Punti di forza
                          </p>
                          <ul className="flex flex-col gap-1">
                            {influencer.evaluation.strengths.map((s, i) => (
                              <li key={i} className="flex items-start gap-1.5 text-[0.8rem] leading-snug text-sf-ink/80">
                                <Check className="mt-0.5 size-3 shrink-0 text-sf-ok" />
                                {s}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                      {influencer.evaluation.weaknesses?.length ? (
                        <div className="rounded-2xl bg-white/60 p-3">
                          <p className="mb-1.5 text-xs font-semibold text-sf-bad">
                            Punti deboli
                          </p>
                          <ul className="flex flex-col gap-1">
                            {influencer.evaluation.weaknesses.map((w, i) => (
                              <li key={i} className="flex items-start gap-1.5 text-[0.8rem] leading-snug text-sf-ink/80">
                                <ThumbsDown className="mt-0.5 size-3 shrink-0 text-sf-bad" />
                                {w}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                    </div>
                  )}
                </section>
              ) : (
                <section className="rounded-3xl bg-white/60 p-4 text-sm text-sf-mut">
                  Nessuna valutazione MuseAI disponibile per questo profilo.
                </section>
              )}
            </div>

            {/* Azioni */}
            <div className="border-t border-white/60 bg-white/50 p-4 backdrop-blur-sm">
              {influencer.approval_status === "pending" ? (
                <div className="grid grid-cols-2 gap-2.5">
                  <Button
                    onClick={() => onStatusChange(influencer, "accepted")}
                    disabled={busy}
                    className="h-11 gap-2 rounded-full bg-sf-ok font-semibold text-white hover:bg-sf-ok/85"
                  >
                    <ThumbsUp className="size-4" />
                    Accetta
                  </Button>
                  <Button
                    onClick={() => onStatusChange(influencer, "rejected")}
                    disabled={busy}
                    variant="outline"
                    className="h-11 gap-2 rounded-full border-sf-bad/30 font-semibold text-sf-bad hover:bg-sf-bad/10 hover:text-sf-bad"
                  >
                    <ThumbsDown className="size-4" />
                    Rifiuta
                  </Button>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-sf-mut">
                    Profilo <strong className="font-semibold">{statusLabel(influencer.approval_status).toLowerCase()}</strong>
                    {influencer.reviewed_at ? " · decisione registrata" : ""}
                  </p>
                  <Button
                    onClick={() => onStatusChange(influencer, "pending")}
                    disabled={busy}
                    variant="ghost"
                    size="sm"
                    className="gap-1.5 rounded-full text-sf-warn hover:text-sf-warn"
                  >
                    <Undo2 className="size-3.5" />
                    Riporta in attesa
                  </Button>
                </div>
              )}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
