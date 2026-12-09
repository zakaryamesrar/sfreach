import { UsersRound } from "lucide-react";
import { getBatches, getInfluencers, isDbNotReady } from "@/lib/data";
import { DbNotReady } from "@/components/dashboard/db-not-ready";
import { EmptyState } from "@/components/dashboard/empty-state";
import { InfluencersView } from "@/components/influencers/influencers-view";
import type { InfluencerWithEvaluation } from "@/lib/types";

type PageState =
  | {
      kind: "ok";
      influencers: InfluencerWithEvaluation[];
      batch: { id: string; label: string } | null;
    }
  | { kind: "db-not-ready" }
  | { kind: "error" };

export default async function InfluencersPage({
  searchParams,
}: {
  searchParams: Promise<{ batch?: string }>;
}) {
  let state: PageState;
  try {
    const { batch: batchId } = await searchParams;
    const influencers = await getInfluencers();

    let batch: { id: string; label: string } | null = null;
    if (batchId) {
      const batches = await getBatches();
      const found = batches.find((b) => b.id === batchId);
      if (found) batch = { id: found.id, label: found.batch_reference };
    }
    state = { kind: "ok", influencers, batch };
  } catch (error) {
    state = isDbNotReady(error)
      ? { kind: "db-not-ready" }
      : (console.error("[Influencer]", error), { kind: "error" });
  }

  if (state.kind === "db-not-ready") return <DbNotReady />;
  if (state.kind === "error") {
    return (
      <EmptyState
        icon={UsersRound}
        title="Si è verificato un errore"
        hint="Controlla la console del server per i dettagli e ricarica la pagina."
      />
    );
  }

  return <InfluencersView initial={state.influencers} initialBatch={state.batch} />;
}
