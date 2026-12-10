"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Inbox,
  Search,
  SlidersHorizontal,
  ThumbsDown,
  ThumbsUp,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PlatformIcon, PLATFORM_LABELS } from "@/components/dashboard/platform-icon";
import { ScoreChip } from "@/components/dashboard/score-chip";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { UserAvatar } from "@/components/dashboard/user-avatar";
import { InfluencerDrawer } from "./influencer-drawer";
import { formatCompact, formatEngagement } from "@/lib/format";
import type { ApprovalStatus, InfluencerWithEvaluation, Platform } from "@/lib/types";
import { cn } from "@/lib/utils";

type SortKey =
  | "recenti"
  | "follower_desc"
  | "follower_asc"
  | "engagement_desc"
  | "score_desc";

/** Quante card/righe mostrare per "pagina" di infinite scroll. */
const PAGE_SIZE = 30;

const SORT_LABELS: Record<SortKey, string> = {
  recenti: "Più recenti",
  follower_desc: "Follower ↓",
  follower_asc: "Follower ↑",
  engagement_desc: "Engagement ↓",
  score_desc: "Punteggio MuseAI ↓",
};

const PLATFORM_OPTIONS: Platform[] = ["tiktok", "instagram", "youtube"];
const STATUS_OPTIONS: ApprovalStatus[] = ["pending", "accepted", "rejected"];

/** Card verticale per mobile: tutto visibile, azioni dirette, nessuno scorrimento laterale. */
function InfluencerCardMobile({
  inf,
  busy,
  onOpen,
  onStatus,
}: {
  inf: InfluencerWithEvaluation;
  busy: boolean;
  onOpen: () => void;
  onStatus: (target: InfluencerWithEvaluation, next: ApprovalStatus) => void;
}) {
  return (
    <li
      className="flex flex-col gap-2.5 border-b border-sf-line py-3.5 active:bg-sf-purple-bg/25"
      onClick={onOpen}
    >
      <div className="flex items-center gap-2.5">
        <UserAvatar username={inf.username} src={inf.profile_picture} className="size-10" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-sf-ink">@{inf.username}</p>
          <p className="flex items-center gap-1 text-xs text-sf-mut2">
            <PlatformIcon platform={inf.platform} className="size-3" />
            {PLATFORM_LABELS[inf.platform]} · <span className="capitalize">{inf.niche}</span>
          </p>
        </div>
        {inf.evaluation ? (
          <ScoreChip score={inf.evaluation.score} className="shrink-0" />
        ) : (
          <span className="text-xs text-sf-mut2">—</span>
        )}
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <StatusBadge status={inf.approval_status} />
          <span className="truncate text-xs tabular-nums text-sf-ink/75">
            {formatCompact(inf.followers)} follower · {formatEngagement(inf.engagement_rate)}
          </span>
        </div>
        <div
          className="flex shrink-0 items-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          <Button
            size="icon-sm"
            variant="ghost"
            disabled={busy}
            aria-label={`Accetta @${inf.username}`}
            onClick={() => onStatus(inf, "accepted")}
            className={cn(
              "size-9 rounded-full",
              inf.approval_status === "accepted"
                ? "bg-sf-ok/15 text-sf-ok"
                : "text-sf-mut hover:bg-sf-ok/10 hover:text-sf-ok"
            )}
          >
            <ThumbsUp className="size-4" />
          </Button>
          <Button
            size="icon-sm"
            variant="ghost"
            disabled={busy}
            aria-label={`Rifiuta @${inf.username}`}
            onClick={() => onStatus(inf, "rejected")}
            className={cn(
              "size-9 rounded-full",
              inf.approval_status === "rejected"
                ? "bg-sf-bad/15 text-sf-bad"
                : "text-sf-mut hover:bg-sf-bad/10 hover:text-sf-bad"
            )}
          >
            <ThumbsDown className="size-4" />
          </Button>
        </div>
      </div>
    </li>
  );
}

export function InfluencersView({
  initial,
  initialBatch = null,
}: {
  initial: InfluencerWithEvaluation[];
  initialBatch?: { id: string; label: string } | null;
}) {
  const router = useRouter();
  const [list, setList] = useState(initial);
  const [query, setQuery] = useState("");
  const [platform, setPlatform] = useState<"all" | Platform>("all");
  const [niche, setNiche] = useState("all");
  const [status, setStatus] = useState<"all" | ApprovalStatus>("all");
  const [batchFilter, setBatchFilter] = useState<{ id: string; label: string } | null>(
    initialBatch
  );
  const [sort, setSort] = useState<SortKey>("recenti");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<InfluencerWithEvaluation | null>(null);

  const niches = useMemo(
    () => [...new Set(initial.map((i) => i.niche))].sort(),
    [initial]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const result = list.filter((inf) => {
      if (q && !inf.username.toLowerCase().includes(q)) return false;
      if (platform !== "all" && inf.platform !== platform) return false;
      if (niche !== "all" && inf.niche !== niche) return false;
      if (status !== "all" && inf.approval_status !== status) return false;
      if (batchFilter && inf.batch_id !== batchFilter.id) return false;
      return true;
    });

    switch (sort) {
      case "follower_desc":
        result.sort((a, b) => b.followers - a.followers);
        break;
      case "follower_asc":
        result.sort((a, b) => a.followers - b.followers);
        break;
      case "engagement_desc":
        result.sort((a, b) => b.engagement_rate - a.engagement_rate);
        break;
      case "score_desc":
        result.sort((a, b) => (b.evaluation?.score ?? -1) - (a.evaluation?.score ?? -1));
        break;
      default:
        result.sort((a, b) => b.created_at.localeCompare(a.created_at));
    }
    return result;
  }, [list, query, platform, niche, status, batchFilter, sort]);

  const selected = selectedId ? list.find((i) => i.id === selectedId) ?? null : null;
  const hasFilters =
    query !== "" ||
    platform !== "all" ||
    niche !== "all" ||
    status !== "all" ||
    batchFilter !== null;

  function resetFilters() {
    setQuery("");
    setPlatform("all");
    setNiche("all");
    setStatus("all");
    setBatchFilter(null);
  }

  /* Infinite scroll: la lista mostra PAGE_SIZE elementi e ne aggiunge
     automaticamente quando il sentinel entra nel viewport.
     Cambiare filtri/ordinamento riporta la lista alla prima pagina
     (reset al cambio di "chiave filtri" — pattern React adjust-state-in-render). */
  const filterKey = `${query}|${platform}|${niche}|${status}|${batchFilter?.id ?? ""}|${sort}`;
  const [page, setPage] = useState({ key: filterKey, count: PAGE_SIZE });
  if (page.key !== filterKey) {
    setPage({ key: filterKey, count: PAGE_SIZE });
  }
  const visibleCount = page.key === filterKey ? page.count : PAGE_SIZE;
  const setVisibleCount = useCallback(
    (updater: (count: number) => number) =>
      setPage({ key: filterKey, count: updater(visibleCount) }),
    [filterKey, visibleCount]
  );
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const visible = useMemo(
    () => filtered.slice(0, visibleCount),
    [filtered, visibleCount]
  );
  const hasMore = visibleCount < filtered.length;

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setVisibleCount((count) => Math.min(count + PAGE_SIZE, filtered.length));
        }
      },
      { rootMargin: "400px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, filtered.length, setVisibleCount]);

  /** Aggiornamento ottimistico: il backend resta la fonte di verità. */
  async function applyStatus(
    target: InfluencerWithEvaluation,
    next: ApprovalStatus
  ) {
    if (busyId) return;
    setBusyId(target.id);
    setRejectTarget(null);
    const snapshot = list;
    const reviewedAt = new Date().toISOString();
    setList((l) =>
      l.map((i) =>
        i.id === target.id
          ? { ...i, approval_status: next, reviewed_at: reviewedAt }
          : i
      )
    );

    try {
      const res = await fetch(`/api/influencers/${target.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      if (!res.ok) {
        const payload = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(payload?.error ?? `HTTP ${res.status}`);
      }
      const message =
        next === "accepted"
          ? `@${target.username} accettato`
          : next === "rejected"
            ? `@${target.username} rifiutato`
            : `@${target.username} riportato in attesa`;
      toast.success(message);
      router.refresh();
    } catch {
      setList(snapshot);
      toast.error("La decisione non è stata salvata. Riprova.");
    } finally {
      setBusyId(null);
    }
  }

  function handleStatusChange(
    target: InfluencerWithEvaluation,
    next: ApprovalStatus
  ) {
    // Il rifiuto è potenzialmente distruttivo: chiede conferma.
    if (next === "rejected" && target.approval_status !== "rejected") {
      setRejectTarget(target);
      return;
    }
    void applyStatus(target, next);
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Toolbar — su mobile è una riga scorrevole con il dito */}
      <div className="sf-glass-strong sf-no-scrollbar flex flex-nowrap items-center gap-2 overflow-x-auto p-2.5 md:flex-wrap md:overflow-x-visible">
        <div className="relative w-44 shrink-0 md:w-auto md:min-w-[220px] md:flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-sf-mut2" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cerca per username…"
            className="h-10 rounded-full border-0 bg-white/70 pl-10 pr-8"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-sf-mut2 hover:text-sf-ink"
              aria-label="Cancella ricerca"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        <Select value={platform} onValueChange={(v) => setPlatform(v as typeof platform)}>
          <SelectTrigger className="h-10 w-[130px] rounded-full border-0 bg-white/70">
            <SelectValue placeholder="Piattaforma" />
          </SelectTrigger>
          <SelectContent className="rounded-2xl border-sf-line">
            <SelectItem value="all">Tutte le piattaforme</SelectItem>
            {PLATFORM_OPTIONS.map((p) => (
              <SelectItem key={p} value={p}>
                {PLATFORM_LABELS[p]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={niche} onValueChange={setNiche}>
          <SelectTrigger className="h-10 w-[120px] rounded-full border-0 bg-white/70">
            <SelectValue placeholder="Nicchia" />
          </SelectTrigger>
          <SelectContent className="rounded-2xl border-sf-line">
            <SelectItem value="all">Tutte le nicchie</SelectItem>
            {niches.map((n) => (
              <SelectItem key={n} value={n}>
                {n}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={status} onValueChange={(v) => setStatus(v as typeof status)}>
          <SelectTrigger className="h-10 w-[130px] rounded-full border-0 bg-white/70">
            <SelectValue placeholder="Stato" />
          </SelectTrigger>
          <SelectContent className="rounded-2xl border-sf-line">
            <SelectItem value="all">Tutti gli stati</SelectItem>
            {STATUS_OPTIONS.map((s) => (
              <SelectItem key={s} value={s}>
                {s === "pending" ? "In attesa" : s === "accepted" ? "Accettato" : "Rifiutato"}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {batchFilter && (
          <Badge
            variant="secondary"
            className="h-10 gap-1.5 rounded-full px-3.5 text-sm text-sf-purple-deep"
          >
            Batch: {batchFilter.label}
            <button
              onClick={() => setBatchFilter(null)}
              aria-label="Rimuovi filtro batch"
              className="ml-0.5 text-sf-purple-deep/60 hover:text-sf-purple-deep"
            >
              <X className="size-3.5" />
            </button>
          </Badge>
        )}

        <div className="ml-auto flex items-center gap-2">
          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={resetFilters}
              className="h-10 gap-1.5 rounded-full px-3 text-sf-purple hover:text-sf-purple-deep"
            >
              <X className="size-3.5" />
              Azzera
            </Button>
          )}
          <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
            <SelectTrigger className="h-10 w-[150px] rounded-full border-0 bg-white/70">
              <SlidersHorizontal className="size-3.5 text-sf-mut2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="rounded-2xl border-sf-line">
              {(Object.keys(SORT_LABELS) as SortKey[]).map((key) => (
                <SelectItem key={key} value={key}>
                  {SORT_LABELS[key]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Tabella */}
      {list.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="Nessun influencer ricevuto"
          hint="Quando MuseAI invia una discovery batch, i profili compaiono qui per la revisione. Puoi anche generare dati di esempio con npm run seed (vedi SETUP.md)."
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Nessun risultato per i filtri correnti"
          hint="Prova a modificare la ricerca o ad azzerare i filtri."
        >
          <Button onClick={resetFilters} className="sf-btn-primary h-9 rounded-full px-4">
            Azzera i filtri
          </Button>
        </EmptyState>
      ) : (
        <>
          {/* Mobile: feed verticale semplice — niente contenitore, niente slide laterale */}
          <ul className="md:hidden">
            {visible.map((inf) => (
              <InfluencerCardMobile
                key={inf.id}
                inf={inf}
                busy={busyId !== null}
                onOpen={() => setSelectedId(inf.id)}
                onStatus={handleStatusChange}
              />
            ))}
          </ul>

          {/* Desktop: tabella completa */}
          <div className="sf-glass hidden overflow-hidden md:block">
          <div className="overflow-x-auto">
            <Table className="min-w-[540px]">
              <TableHeader>
                <TableRow className="border-white/60 hover:bg-transparent">
                  <TableHead className="pl-3 text-sf-mut2 md:pl-5">Influencer</TableHead>
                  <TableHead className="text-right text-sf-mut2">Follower</TableHead>
                  <TableHead className="text-right text-sf-mut2">Engagement</TableHead>
                  <TableHead className="hidden text-sf-mut2 md:table-cell">Nicchia</TableHead>
                  <TableHead className="text-sf-mut2">Punteggio</TableHead>
                  <TableHead className="text-sf-mut2">Stato</TableHead>
                  <TableHead className="pr-3 text-right text-sf-mut2 md:pr-5">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((inf) => {
                  const busy = busyId === inf.id;
                  return (
                    <TableRow
                      key={inf.id}
                      onClick={() => setSelectedId(inf.id)}
                      className="cursor-pointer border-white/50 transition-colors hover:bg-sf-purple-bg/40"
                    >
                      <TableCell className="pl-3 md:pl-5">
                        <div className="flex items-center gap-2 md:gap-3">
                          <UserAvatar username={inf.username} src={inf.profile_picture} className="size-9" />
                          <div className="min-w-0">
                            <p className="max-w-[150px] truncate font-semibold text-sf-ink">
                              @{inf.username}
                            </p>
                            <p className="flex items-center gap-1 text-xs text-sf-mut2">
                              <PlatformIcon platform={inf.platform} className="size-3" />
                              {PLATFORM_LABELS[inf.platform]}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-medium tabular-nums text-sf-ink/85">
                        {formatCompact(inf.followers)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-sf-ink/85">
                        {formatEngagement(inf.engagement_rate)}
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium capitalize text-sf-mut">
                          {inf.niche}
                        </span>
                      </TableCell>
                      <TableCell>
                        {inf.evaluation ? (
                          <ScoreChip score={inf.evaluation.score} />
                        ) : (
                          <span className="text-xs text-sf-mut2">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={inf.approval_status} />
                      </TableCell>
                      <TableCell className="pr-2 md:pr-5">
                        <div
                          className="flex items-center justify-end gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Button
                            size="icon-sm"
                            variant="ghost"
                            disabled={busy}
                            aria-label={`Accetta @${inf.username}`}
                            title="Accetta"
                            onClick={() => handleStatusChange(inf, "accepted")}
                            className={cn(
                              "rounded-full hover:bg-sf-ok/10 hover:text-sf-ok",
                              inf.approval_status === "accepted" && "text-sf-ok"
                            )}
                          >
                            <ThumbsUp className="size-3.5" />
                          </Button>
                          <Button
                            size="icon-sm"
                            variant="ghost"
                            disabled={busy}
                            aria-label={`Rifiuta @${inf.username}`}
                            title="Rifiuta"
                            onClick={() => handleStatusChange(inf, "rejected")}
                            className={cn(
                              "rounded-full hover:bg-sf-bad/10 hover:text-sf-bad",
                              inf.approval_status === "rejected" && "text-sf-bad"
                            )}
                          >
                            <ThumbsDown className="size-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          </div>
        </>
      )}

      {/* Sentinel dell'infinite scroll */}
      <div ref={sentinelRef} aria-hidden>
        {hasMore && (
          <p className="py-4 text-center text-xs text-sf-mut2">
            Carico altri profili…
          </p>
        )}
      </div>

      <p className="px-1 text-xs text-sf-mut2">
        {visible.length} di {filtered.length} profili
        {hasMore ? " · scorri per caricare gli altri" : ""}
        {filtered.length > 0 && " · tocca una card per il dettaglio e la valutazione MuseAI"}
      </p>

      <InfluencerDrawer
        influencer={selected}
        busy={busyId !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
        onStatusChange={handleStatusChange}
      />

      {/* Conferma rifiuto */}
      <Dialog open={rejectTarget !== null} onOpenChange={(open) => !open && setRejectTarget(null)}>
        <DialogContent className="sf-glass rounded-[26px] border-0 sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-sf-ink">
              Rifiutare @{rejectTarget?.username}?
            </DialogTitle>
            <DialogDescription className="text-sf-mut">
              Il profilo verrà escluso dalla selezione. Puoi
              riportarlo in attesa in ogni momento dalla sua scheda.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-row gap-2">
            <DialogClose asChild>
              <Button variant="outline" className="h-10 flex-1 rounded-full">
                Annulla
              </Button>
            </DialogClose>
            <Button
              onClick={() => rejectTarget && applyStatus(rejectTarget, "rejected")}
              disabled={busyId !== null}
              className="h-10 flex-1 rounded-full bg-sf-bad font-semibold text-white hover:bg-sf-bad/85"
            >
              Rifiuta
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
