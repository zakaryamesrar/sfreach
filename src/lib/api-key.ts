import "server-only";

import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Confronto della API key in tempo costante (anti timing attack).
 * L'hash SHA-256 normalizza la lunghezza: il tempo di confronto non rivela
 * né il contenuto né la lunghezza del segreto atteso.
 */
export function verifyApiKey(provided: string, expected: string | undefined): boolean {
  if (!expected) return false;
  const a = createHash("sha256").update(provided).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}
