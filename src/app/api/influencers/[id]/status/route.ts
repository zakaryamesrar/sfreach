import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getRepository, isDbNotReady } from "@/lib/data";
import { getSessionUser } from "@/lib/auth";

const statusSchema = z.object({
  status: z.enum(["pending", "accepted", "rejected"]),
});

/** Aggiorna lo stato di approvazione di un influencer (accetta/rifiuta/riapri). */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Non autenticato" }, { status: 401 });
  }

  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON non valido" }, { status: 422 });
  }

  const parsed = statusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Stato non valido", issues: parsed.error.issues },
      { status: 422 }
    );
  }

  try {
    const influencer = await getRepository().updateStatus(
      id,
      parsed.data.status,
      user.id
    );
    return NextResponse.json({ influencer });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "Influencer non trovato") {
      return NextResponse.json({ error: message }, { status: 404 });
    }
    if (isDbNotReady(error)) {
      return NextResponse.json({ error: "Database non inizializzato" }, { status: 503 });
    }
    console.error("[PATCH /api/influencers/:id/status]", error);
    return NextResponse.json({ error: "Errore interno" }, { status: 500 });
  }
}
