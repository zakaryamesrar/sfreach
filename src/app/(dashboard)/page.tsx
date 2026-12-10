import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  History,
  Send,
  Users,
  XCircle,
} from "lucide-react";
import { getActivity, getBatches, getStats, isDbNotReady } from "@/lib/data";
import { ActivityList } from "@/components/dashboard/activity-list";
import { BatchList } from "@/components/dashboard/batch-list";
import { DbNotReady } from "@/components/dashboard/db-not-ready";
import { EmptyState } from "@/components/dashboard/empty-state";
import { StatCard } from "@/components/dashboard/stat-card";
import { Button } from "@/components/ui/button";
import type { ActivityEntry, BatchWithProgress, OverviewStats } from "@/lib/types";

type PageState =
  | { kind: "ok"; stats: OverviewStats; batches: BatchWithProgress[]; activity: ActivityEntry[] }
  | { kind: "db-not-ready" }
  | { kind: "error" };

export default async function OverviewPage() {
  let state: PageState;
  try {
    const [stats, batches, activity] = await Promise.all([
      getStats(),
      getBatches(),
      getActivity(8),
    ]);
    state = { kind: "ok", stats, batches, activity };
  } catch (error) {
    state = isDbNotReady(error)
      ? { kind: "db-not-ready" }
      : (console.error("[Panoramica]", error), { kind: "error" });
  }

  if (state.kind === "db-not-ready") return <DbNotReady />;
  if (state.kind === "error") {
    return (
      <EmptyState
        icon={ArrowRight}
        title="Si è verificato un errore"
        hint="Controlla la console del server per i dettagli e ricarica la pagina."
      />
    );
  }

  const { stats, batches, activity } = state;
  return (
    <div className="flex flex-col gap-4">
      {/* Hero scuro */}
      <section className="sf-dark px-5 py-6 md:px-8 md:py-7">
        <p className="text-sm font-medium text-white/60">Short Friend · SFReach</p>
        <h2 className="mt-1.5 max-w-2xl text-2xl font-bold leading-snug md:text-[1.75rem]">
          La discovery è <span className="sf-it-light">intelligenza</span>, la scelta
          è tua.
        </h2>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/65">
          MuseAI ha inviato <strong className="font-semibold text-white">{stats.total}</strong>{" "}
          profili valutati.{" "}
          {stats.pending > 0 ? (
            <>
              <strong className="font-semibold text-white">{stats.pending}</strong>{" "}
              aspettano la tua revisione.
            </>
          ) : (
            "Tutti i profili sono stati revisionati. Ottimo lavoro."
          )}
        </p>
        <Button
          asChild
          className="mt-4 h-10 rounded-full bg-white px-5 font-semibold text-sf-ink hover:bg-white/90"
        >
          <Link href="/influencers">
            Apri la revisione
            <ArrowRight className="size-4" />
          </Link>
        </Button>
      </section>

      {/* Statistiche */}
      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-4">
        <StatCard label="Influencer scoperti" value={stats.total} icon={Users} />
        <StatCard label="In attesa" value={stats.pending} icon={Clock} tone="warn" />
        <StatCard label="Accettati" value={stats.accepted} icon={CheckCircle2} tone="ok" />
        <StatCard label="Rifiutati" value={stats.rejected} icon={XCircle} tone="bad" />
      </section>

      {/* Batch recenti + attività */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="sf-glass p-5">
          <div className="mb-1 flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-bold text-sf-ink">
              <Send className="size-4 text-sf-purple" />
              Batch recenti
            </h3>
          </div>
          {batches.length > 0 ? (
            <BatchList batches={batches} />
          ) : (
            <EmptyState
              icon={Send}
              title="Nessun batch ricevuto"
              hint="Quando MuseAI invia una discovery batch, appare qui."
            />
          )}
        </div>

        <div className="sf-glass p-5">
          <div className="mb-1 flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-bold text-sf-ink">
              <History className="size-4 text-sf-purple" />
              Attività recente
            </h3>
          </div>
          {activity.length > 0 ? (
            <ActivityList entries={activity} />
          ) : (
            <EmptyState
              icon={History}
              title="Nessuna attività"
              hint="Le decisioni di revisione e i batch ricevuti compaiono in questa cronologia."
            />
          )}
        </div>
      </section>
    </div>
  );
}
