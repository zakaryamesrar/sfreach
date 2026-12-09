import "server-only";

import { isDemoMode } from "./supabase/config";
import { createSessionClient } from "./supabase/server";

export interface SessionUser {
  id: string;
  email: string | null;
}

/** Utente corrente (o utente fittizio in modalità demo). Null se non autenticato. */
export async function getSessionUser(): Promise<SessionUser | null> {
  if (isDemoMode()) return { id: "demo-admin", email: null };

  const supabase = await createSessionClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return user ? { id: user.id, email: user.email ?? null } : null;
}
