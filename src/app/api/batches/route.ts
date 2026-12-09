import { NextResponse, type NextRequest } from "next/server";
import { getRepository, isDbNotReady } from "@/lib/data";
import { museBatchSchema } from "@/lib/muse-schema";
import { getSessionUser } from "@/lib/auth";
import { verifyApiKey } from "@/lib/api-key";

/**
 * Ingestione MuseAI: POST server-to-server autenticato con x-api-key.
 * Le letture (GET) richiedono una sessione amministratore.
 */
export async function POST(request: NextRequest) {
  const apiKey = request.headers.get("x-api-key");
  const expected = process.env.MUSE_API_KEY;

  if (!verifyApiKey(apiKey ?? "", expected)) {
    return NextResponse.json({ error: "API key non valida" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON non valido" }, { status: 422 });
  }

  const parsed = museBatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Payload non valido", issues: parsed.error.issues },
      { status: 422 }
    );
  }

  try {
    const result = await getRepository().createBatch(parsed.data);
    if (result.status === "duplicate") {
      return NextResponse.json(
        {
          error: "Batch già esistente (batch_reference duplicata)",
          batch_id: result.batchId,
        },
        { status: 409 }
      );
    }
    return NextResponse.json(
      {
        status: "created",
        batch_id: result.batchId,
        total_influencers: parsed.data.influencers.length,
      },
      { status: 201 }
    );
  } catch (error) {
    if (isDbNotReady(error)) {
      return NextResponse.json(
        { error: "Database non inizializzato: esegui supabase/schema.sql" },
        { status: 503 }
      );
    }
    console.error("[POST /api/batches]", error);
    return NextResponse.json({ error: "Errore interno" }, { status: 500 });
  }
}

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Non autenticato" }, { status: 401 });
  }
  try {
    const batches = await getRepository().getBatches();
    return NextResponse.json({ batches });
  } catch (error) {
    if (isDbNotReady(error)) {
      return NextResponse.json({ error: "Database non inizializzato" }, { status: 503 });
    }
    console.error("[GET /api/batches]", error);
    return NextResponse.json({ error: "Errore interno" }, { status: 500 });
  }
}
