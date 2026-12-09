import { NextResponse, type NextRequest } from "next/server";
import { getRepository, isDbNotReady } from "@/lib/data";
import { getSessionUser } from "@/lib/auth";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Non autenticato" }, { status: 401 });
  }
  const { id } = await params;
  try {
    const influencer = await getRepository().getInfluencer(id);
    if (!influencer) {
      return NextResponse.json({ error: "Influencer non trovato" }, { status: 404 });
    }
    return NextResponse.json({ influencer });
  } catch (error) {
    if (isDbNotReady(error)) {
      return NextResponse.json({ error: "Database non inizializzato" }, { status: 503 });
    }
    console.error("[GET /api/influencers/:id]", error);
    return NextResponse.json({ error: "Errore interno" }, { status: 500 });
  }
}
