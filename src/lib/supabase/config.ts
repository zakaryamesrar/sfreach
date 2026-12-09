/**
 * Configurazione Supabase — letta solo lato server/edge.
 * Le chiavi sensibili non raggiungono mai il browser.
 */

export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

/** Chiave publishable (ex anon) — usata da browser e middleware. */
export const SUPABASE_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  "";

/** Chiave segreta (sb_secret_… o service_role) — solo lato server, mai nel bundle client. */
export const SUPABASE_SECRET_KEY =
  process.env.SUPABASE_SECRET_KEY ??
  process.env.SUPABASE_SERVICE_ROLE_KEY ??
  "";

export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);
}

export function hasSecretKey(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_SECRET_KEY);
}

/** Modalità demo: dati locali, nessuna chiamata al database reale. */
export function isDemoMode(): boolean {
  return process.env.DEMO_MODE === "1" || !isSupabaseConfigured();
}
