import { NextResponse } from "next/server";
import { getRepository, isDbNotReady } from "@/lib/data";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Non autenticato" }, { status: 401 });
  }
  try {
    const influencers = await getRepository().getInfluencers();
    return NextResponse.json({ influencers });
  } catch (error) {
    if (isDbNotReady(error)) {
      return NextResponse.json({ error: "Database non inizializzato" }, { status: 503 });
    }
    console.error("[GET /api/influencers]", error);
    return NextResponse.json({ error: "Errore interno" }, { status: 500 });
  }
}
