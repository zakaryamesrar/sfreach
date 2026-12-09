import { NextResponse } from "next/server";
import { getRepository, isDbNotReady } from "@/lib/data";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Non autenticato" }, { status: 401 });
  }
  try {
    const activity = await getRepository().getActivity(50);
    return NextResponse.json({ activity });
  } catch (error) {
    if (isDbNotReady(error)) {
      return NextResponse.json({ error: "Database non inizializzato" }, { status: 503 });
    }
    console.error("[GET /api/activity]", error);
    return NextResponse.json({ error: "Errore interno" }, { status: 500 });
  }
}
