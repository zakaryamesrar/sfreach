"use client";

import Link from "next/link";
import { Sparkles } from "lucide-react";
import { formatRelative } from "@/lib/format";
import type { BatchWithProgress } from "@/lib/types";

/** Riga batch: riferimento, dimensione, avanzamento revisione. */
export function BatchRow({ batch }: { batch: BatchWithProgress }) {
  const reviewed = batch.accepted + batch.rejected;
  const total = batch.total_influencers || 1;
  const pct = Math.round((reviewed / total) * 100);

  return (
    <div className="flex items-center gap-4 py-3.5">
      <div className="sf-icon-cover-dark hidden size-10 shrink-0 items-center justify-center rounded-2xl text-white sm:flex">
        <Sparkles className="size-4.5" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-sf-ink">
          {batch.batch_reference}
        </p>
        <p className="truncate text-xs text-sf-mut">
          {batch.total_influencers} influencer · {formatRelative(batch.submitted_at)}
        </p>
      </div>

      <div className="w-28 shrink-0 sm:w-36">
        <div className="mb-1 flex justify-between text-[0.7rem] font-medium text-sf-mut">
          <span>Revisione</span>
          <span className="tabular-nums">{pct}%</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-sf-purple-bg">
          <div
            className="sf-btn-primary h-full rounded-full transition-[width] duration-300 ease-[var(--ease-sf)]"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    </div>
  );
}

export function BatchList({ batches }: { batches: BatchWithProgress[] }) {
  return (
    <ul className="flex flex-col divide-y divide-sf-line">
      {batches.map((batch) => (
        <li key={batch.id}>
          <Link
            href={`/influencers?batch=${batch.id}`}
            className="sf-lift block rounded-2xl px-1 transition-opacity hover:opacity-80"
            title={`Apri i ${batch.total_influencers} influencer del batch`}
          >
            <BatchRow batch={batch} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
