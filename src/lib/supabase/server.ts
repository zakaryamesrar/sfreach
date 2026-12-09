import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import {
  SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_SECRET_KEY,
  SUPABASE_URL,
} from "./config";

/**
 * Client Supabase per route handlers e server components:
 * usa la sessione dell'amministratore (cookie) e rispetta RLS.
 */
export async function createSessionClient() {
  const cookieStore = await cookies();

  return createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Chiamate da server component: il middleware rinnova la sessione.
        }
      },
    },
  });
}

/**
 * Client con privilegi elevati per operazioni trusted lato server
 * (repository dei dati, ingestione MuseAI). Bypassa RLS.
 * Mai importare questo modulo da codice client.
 */
export function createServiceClient() {
  return createSupabaseClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
