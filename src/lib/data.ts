import "server-only";

import {
  demoActivity,
  demoBatches,
  demoInfluencers,
  demoStats,
} from "./demo-data";
import { isDemoMode } from "./supabase/config";
import { createServiceClient } from "./supabase/server";
import type { MuseBatchPayload } from "./muse-schema";
import type {
  ActivityEntry,
  ApprovalStatus,
  Batch,
  BatchWithProgress,
  Influencer,
  InfluencerWithEvaluation,
  OverviewStats,
} from "./types";

/** Errore: lo schema del database non è ancora stato applicato. */
export class DbNotReadyError extends Error {
  constructor() {
    super(
      "Il database non è inizializzato: esegui supabase/schema.sql nel SQL Editor di Supabase."
    );
    this.name = "DbNotReadyError";
  }
}

export function isDbNotReady(error: unknown): boolean {
  const e = error as { code?: string; message?: string };
  return (
    e?.code === "42P01" ||
    /relation .* does not exist/i.test(e?.message ?? "") ||
    /schema cache/i.test(e?.message ?? "")
  );
}

export interface CreateBatchResult {
  status: "created" | "duplicate";
  batchId: string;
}

export interface DataRepository {
  getStats(): Promise<OverviewStats>;
  getInfluencers(): Promise<InfluencerWithEvaluation[]>;
  getInfluencer(id: string): Promise<InfluencerWithEvaluation | null>;
  updateStatus(
    id: string,
    next: ApprovalStatus,
    userId: string | null
  ): Promise<Influencer>;
  getBatches(): Promise<BatchWithProgress[]>;
  getBatchDetail(
    id: string
  ): Promise<{ batch: BatchWithProgress; influencers: InfluencerWithEvaluation[] } | null>;
  getActivity(limit: number): Promise<ActivityEntry[]>;
  createBatch(payload: MuseBatchPayload): Promise<CreateBatchResult>;
}

/* ------------------------------------------------------------------ */
/* Implementazione Supabase                                            */
/* ------------------------------------------------------------------ */

function mapInfluencer(row: Record<string, unknown>): InfluencerWithEvaluation {
  const { evaluations, ...rest } = row as unknown as {
    evaluations?: Record<string, unknown>[];
  } & Influencer;
  return {
    ...rest,
    evaluation: evaluations?.[0] ?? null,
  } as InfluencerWithEvaluation;
}

async function batchProgressRows() {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("influencers")
    .select("batch_id, approval_status");
  if (error) throw error;
  const progress = new Map<string, { pending: number; accepted: number; rejected: number }>();
  for (const row of data as { batch_id: string; approval_status: ApprovalStatus }[]) {
    const entry = progress.get(row.batch_id) ?? { pending: 0, accepted: 0, rejected: 0 };
    entry[row.approval_status] += 1;
    progress.set(row.batch_id, entry);
  }
  return progress;
}

function withProgress(
  batch: Batch,
  progress: Map<string, { pending: number; accepted: number; rejected: number }>
): BatchWithProgress {
  const counts = progress.get(batch.id) ?? { pending: 0, accepted: 0, rejected: 0 };
  return { ...batch, ...counts };
}

const supabaseRepo: DataRepository = {
  async getStats() {
    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from("influencers")
      .select("approval_status");
    if (error) throw error;
    const rows = data as { approval_status: ApprovalStatus }[];
    return {
      total: rows.length,
      pending: rows.filter((r) => r.approval_status === "pending").length,
      accepted: rows.filter((r) => r.approval_status === "accepted").length,
      rejected: rows.filter((r) => r.approval_status === "rejected").length,
    };
  },

  async getInfluencers() {
    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from("influencers")
      .select("*, evaluations(*)")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data as Record<string, unknown>[]).map(mapInfluencer);
  },

  async getInfluencer(id) {
    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from("influencers")
      .select("*, evaluations(*)")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    return data ? mapInfluencer(data as Record<string, unknown>) : null;
  },

  async updateStatus(id, next, userId) {
    const supabase = createServiceClient();
    const { data: current, error: fetchError } = await supabase
      .from("influencers")
      .select("id, approval_status")
      .eq("id", id)
      .maybeSingle();
    if (fetchError) throw fetchError;
    const existing = current as { id: string; approval_status: ApprovalStatus } | null;
    if (!existing) throw new Error("Influencer non trovato");

    if (existing.approval_status === next) {
      const { data: row, error } = await supabase
        .from("influencers")
        .select("*")
        .eq("id", id)
        .single();
      if (error) throw error;
      return row as Influencer;
    }

    const { data: updated, error: updateError } = await supabase
      .from("influencers")
      .update({ approval_status: next, reviewed_at: new Date().toISOString() })
      .eq("id", id)
      .select("*")
      .single();
    if (updateError) throw updateError;

    const action =
      next === "accepted" ? "accepted" : next === "rejected" ? "rejected" : "reopened";
    const { error: logError } = await supabase.from("activity_logs").insert({
      influencer_id: id,
      user_id: userId,
      action,
      previous_status: existing.approval_status,
      new_status: next,
    });
    if (logError) throw logError;

    return updated as Influencer;
  },

  async getBatches() {
    const supabase = createServiceClient();
    const [{ data, error }, progress] = await Promise.all([
      supabase
        .from("batches")
        .select("*")
        .order("submitted_at", { ascending: false }),
      batchProgressRows(),
    ]);
    if (error) throw error;
    return ((data ?? []) as Batch[]).map((b) => withProgress(b, progress));
  },

  async getBatchDetail(id) {
    const supabase = createServiceClient();
    const { data: batch, error } = await supabase
      .from("batches")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    if (!batch) return null;

    const { data: rows, error: infErr } = await supabase
      .from("influencers")
      .select("*, evaluations(*)")
      .eq("batch_id", id)
      .order("created_at", { ascending: true });
    if (infErr) throw infErr;

    const influencers = (rows as Record<string, unknown>[]).map(mapInfluencer);
    const counts = { pending: 0, accepted: 0, rejected: 0 };
    for (const inf of influencers) counts[inf.approval_status] += 1;
    return { batch: { ...(batch as Batch), ...counts }, influencers };
  },

  async getActivity(limit) {
    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from("activity_logs")
      .select("*, influencers(username), batches(batch_reference)")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data as unknown as (Record<string, unknown> & {
      influencers?: { username?: string } | null;
      batches?: { batch_reference?: string } | null;
    })[]).map((row) => ({
      id: row.id as string,
      influencer_id: (row.influencer_id as string | null) ?? null,
      batch_id: (row.batch_id as string | null) ?? null,
      user_id: (row.user_id as string | null) ?? null,
      action: row.action as string,
      previous_status: (row.previous_status as ApprovalStatus | null) ?? null,
      new_status: (row.new_status as ApprovalStatus | null) ?? null,
      created_at: row.created_at as string,
      influencer_username: row.influencers?.username ?? null,
      batch_reference: row.batches?.batch_reference ?? null,
    }));
  },

  async createBatch(payload) {
    const supabase = createServiceClient();

    // 1. Idempotenza: batch già ricevuto con questo riferimento.
    const { data: existingBatch, error: batchErr } = await supabase
      .from("batches")
      .select("id")
      .eq("batch_reference", payload.batch_reference)
      .maybeSingle();
    if (batchErr) throw batchErr;
    if (existingBatch) {
      return { status: "duplicate", batchId: (existingBatch as { id: string }).id };
    }

    // 2. Crea il batch.
    const { data: batch, error: createErr } = await supabase
      .from("batches")
      .insert({
        batch_reference: payload.batch_reference,
        status: "processing",
        total_influencers: payload.influencers.length,
      })
      .select("id")
      .single();
    if (createErr) throw createErr;
    const batchId = (batch as { id: string }).id;

    // 3. Upsert influencer: gli username noti vengono aggiornati, non duplicati.
    const { data: upserted, error: upErr } = await supabase
      .from("influencers")
      .upsert(
        payload.influencers.map((inf) => ({
          batch_id: batchId,
          username: inf.username,
          platform: inf.platform,
          profile_url: inf.profile_url,
          profile_picture: inf.profile_picture ?? null,
          followers: inf.followers,
          engagement_rate: inf.engagement_rate,
          niche: inf.niche,
          content_description: inf.content_description ?? null,
        })),
        { onConflict: "platform,username" }
      )
      .select("id, platform, username");
    if (upErr) throw upErr;

    const idByKey = new Map<string, string>();
    for (const row of (upserted ?? []) as { id: string; platform: string; username: string }[]) {
      idByKey.set(`${row.platform}:${row.username.toLowerCase()}`, row.id);
    }

    // 4. Valutazioni MuseAI.
    const evaluations = payload.influencers
      .map((inf) => {
        const influencerId = idByKey.get(`${inf.platform}:${inf.username.toLowerCase()}`);
        if (!influencerId) return null;
        return {
          influencer_id: influencerId,
          score: inf.evaluation.score,
          evaluation_summary: inf.evaluation.evaluation_summary,
          strengths: inf.evaluation.strengths ?? null,
          weaknesses: inf.evaluation.weaknesses ?? null,
          relevance_reason: inf.evaluation.relevance_reason ?? null,
        };
      })
      .filter((v): v is NonNullable<typeof v> => v !== null);
    if (evaluations.length > 0) {
      const { error: evalErr } = await supabase.from("evaluations").insert(evaluations);
      if (evalErr) throw evalErr;
    }

    // 5. Chiudi il batch e registra l'attività.
    const { error: closeErr } = await supabase
      .from("batches")
      .update({ status: "ready", processed_at: new Date().toISOString() })
      .eq("id", batchId);
    if (closeErr) throw closeErr;

    const { error: logErr } = await supabase.from("activity_logs").insert({
      batch_id: batchId,
      action: "batch_received",
    });
    if (logErr) throw logErr;

    return { status: "created", batchId };
  },
};

/* ------------------------------------------------------------------ */
/* Implementazione demo (DEMO_MODE=1 o Supabase non configurato)       */
/* ------------------------------------------------------------------ */

const demoRepo: DataRepository = {
  async getStats() {
    return demoStats();
  },

  async getInfluencers() {
    return [...demoInfluencers].sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  async getInfluencer(id) {
    return demoInfluencers.find((i) => i.id === id) ?? null;
  },

  async updateStatus(id, next) {
    const influencer = demoInfluencers.find((i) => i.id === id);
    if (!influencer) throw new Error("Influencer non trovato");
    influencer.approval_status = next;
    influencer.reviewed_at = new Date().toISOString();
    return influencer;
  },

  async getBatches() {
    return demoBatches();
  },

  async getBatchDetail(id) {
    const batch = demoBatches().find((b) => b.id === id);
    if (!batch) return null;
    const influencers = demoInfluencers
      .filter((i) => i.batch_id === id)
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
    return { batch, influencers };
  },

  async getActivity(limit) {
    return demoActivity(limit);
  },

  async createBatch(payload) {
    const existing = demoBatches().find(
      (b) => b.batch_reference === payload.batch_reference
    );
    if (existing) return { status: "duplicate", batchId: existing.id };
    return { status: "created", batchId: "demo-batch-new" };
  },
};

export function getRepository(): DataRepository {
  return isDemoMode() ? demoRepo : supabaseRepo;
}

/* scorciatoie usate da pagine e route handlers */

export const getStats = () => getRepository().getStats();
export const getInfluencers = () => getRepository().getInfluencers();
export const getInfluencer = (id: string) => getRepository().getInfluencer(id);
export const updateInfluencerStatus = (
  id: string,
  next: ApprovalStatus,
  userId: string | null
) => getRepository().updateStatus(id, next, userId);
export const getBatches = () => getRepository().getBatches();
export const getBatchDetail = (id: string) => getRepository().getBatchDetail(id);
export const getActivity = (limit = 25) => getRepository().getActivity(limit);
export const createBatch = (payload: MuseBatchPayload) =>
  getRepository().createBatch(payload);
