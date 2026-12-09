import { NextResponse, type NextRequest } from "next/server";
import { getBatchDetail, isDbNotReady } from "@/lib/data";
import { getSessionUser } from "@/lib/auth";
import { verifyApiKey } from "@/lib/api-key";

/**
 * Dettaglio di un batch, con lo stato di revisione di ogni influencer.
 * Autenticazione duplice: x-api-key di MuseAI (server-to-server)
 * oppure sessione amministratore.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // 1. API key MuseAI valida, oppure amministratore autenticato.
  const apiKey = request.headers.get("x-api-key");
  const museKey = process.env.MUSE_API_KEY;
  const viaMuseKey = Boolean(apiKey && museKey && verifyApiKey(apiKey, museKey));
  if (!viaMuseKey) {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Non autenticato" }, { status: 401 });
    }
  }

  const { id } = await params;
  try {
    const detail = await getBatchDetail(id);
    if (!detail) {
      return NextResponse.json({ error: "Batch non trovato" }, { status: 404 });
    }

    // Payload essenziale per MuseAI: decisioni, non i profili che già conosce.
    return NextResponse.json({
      batch: detail.batch,
      influencers: detail.influencers.map((inf) => ({
        id: inf.id,
        username: inf.username,
        platform: inf.platform,
        niche: inf.niche,
        approval_status: inf.approval_status,
        reviewed_at: inf.reviewed_at,
        evaluation_score: inf.evaluation?.score ?? null,
      })),
    });
  } catch (error) {
    if (isDbNotReady(error)) {
      return NextResponse.json({ error: "Database non inizializzato" }, { status: 503 });
    }
    console.error("[GET /api/batches/:id]", error);
    return NextResponse.json({ error: "Errore interno" }, { status: 500 });
  }
}
