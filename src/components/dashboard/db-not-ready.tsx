import { Database } from "lucide-react";
import { EmptyState } from "./empty-state";

/** Stato mostrato quando lo schema Supabase non è ancora stato applicato. */
export function DbNotReady() {
  return (
    <EmptyState
      icon={Database}
      title="Database non ancora inizializzato"
      hint="SFReach è collegato a Supabase, ma lo schema non è stato creato. Esegui una volta supabase/schema.sql e i dati appariranno qui."
    >
      <pre className="mt-2 w-full max-w-md overflow-x-auto rounded-2xl bg-sf-black/90 p-4 text-left font-mono text-xs leading-relaxed text-white/80">
        Supabase → SQL Editor → incolla supabase/schema.sql → Run
      </pre>
      <p className="text-xs text-sf-mut2">
        Passaggi completi in SETUP.md — oppure imposta DEMO_MODE=1 in .env.local per
        esplorare l&apos;interfaccia con dati dimostrativi.
      </p>
    </EmptyState>
  );
}
