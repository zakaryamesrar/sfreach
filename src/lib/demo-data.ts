import type {
  ActivityEntry,
  ApprovalStatus,
  Batch,
  BatchStatus,
  BatchWithProgress,
  InfluencerWithEvaluation,
  OverviewStats,
  Platform,
} from "./types";

/**
 * Dataset dimostrativo deterministico — usato quando DEMO_MODE=1
 * o quando Supabase non è ancora configurato.
 * Stesso approccio del prototype SF_DASHBOARD: PRNG seeded, dati realistici.
 */

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20261209);
const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];
const between = (min: number, max: number) => min + rand() * (max - min);
const intBetween = (min: number, max: number) => Math.floor(between(min, max + 1));

const now = Date.now();
const daysAgo = (d: number, hours = 0) =>
  new Date(now - d * 86_400_000 - hours * 3_600_000).toISOString();

const NOMI = [
  "Giulia", "Tommaso", "Sofia", "Leonardo", "Alessia", "Matteo", "Chiara",
  "Davide", "Francesca", "Riccardo", "Martina", "Andrea", "Sara", "Pietro",
  "Elisa", "Gabriele", "Valentina", "Simone", "Camilla", "Lorenzo", "Beatrice",
  "Federico", "Noemi", "Marco",
];
const COGNOMI = [
  "Rinaldi", "Greco", "Ferrari", "Conti", "Marchetti", "Ricci", "Moretti",
  "Fumagalli", "Bianchi", "Vitale", "Gallo", "Rossetti", "Marino", "Ferri",
  "De Luca", "Lombardi", "Serra", "Costa", "Bruni", "Pagano", "Giordano",
  "Villa", "Testa", "Orsini",
];

const NICHI = [
  "moda", "fitness", "food", "travel", "gaming", "bellezza", "musica",
  "tech", "lifestyle", "comedy",
];

const PIATTAFORME: Platform[] = ["tiktok", "tiktok", "tiktok", "instagram", "instagram", "youtube"];

const DESCRIZIONI: Record<string, string[]> = {
  moda: [
    "Outfit del giorno e capsule wardrobe, tono curato e diretto, forte presenza in camera.",
    "Haul e styling economico, transizioni pulite e testi in overlay molto leggibili.",
  ],
  fitness: [
    "Allenamenti a corpo libero e routine in casa, energia alta e dimostrazioni chiare.",
    "Percorsi di trasformazione personale, contenuti motivazionali con before/after.",
  ],
  food: [
    "Ricette veloci in formato verticale, primi piani appetitosi e voice-over caldo.",
    "Street food e recensioni genuine, reazioni autentiche davanti alla camera.",
  ],
  travel: [
    "Vlog di viaggio con colori caldi e montaggio ritmato, ottime location italiane.",
    "Weekend e meta geotaggate, consigli pratici con punti di interesse chiari.",
  ],
  gaming: [
    "Clip di gameplay con reazioni espressive, community molto attiva nei commenti.",
    "Recensioni indie e retrogaming, tono ironico e montaggi veloci.",
  ],
  bellezza: [
    "Tutorial skincare con risultati visibili, illuminazione curata e prime pieghe dettagliate.",
    "Makeup look ispirati a tendenze TikTok, altissimo tasso di salvataggio.",
  ],
  musica: [
    "Cover e snippet originali, ottimo uso dei suoni trending per la promozione musicale.",
    "Contenuti dietro le quinte artistiche, forte connessione con l'audience giovanile.",
  ],
  tech: [
    "Recensioni gadget accessibili, spiegazioni semplici con confronti diretti.",
    "Produttività e app, screenshot e demo a schermo molto chiare.",
  ],
  lifestyle: [
    "Routine quotidiane e organizzazione della casa, estetica morbida e colori pastello.",
    "Vlog motivazionali e organizzazione, community affiatata e commenti lunghi.",
  ],
  comedy: [
    "Sketch brevi con più personaggi, ottime percentuali di ritenzione sul primo secondo.",
    "Ironia sulla vita quotidiana italiana, altissimo potenziale di condivisione.",
  ],
};

const PUNTI_FORZA = [
  "Engagement sopra la media della nicchia",
  "Community piccoli ma molto affezionati",
  "Ottima ritenzione nei primi 3 secondi",
  "Uso efficace dei suoni trending",
  "Estetica coerente con il brand",
  "Alto tasso di salvataggi e condivisioni",
  "Presenza in camera naturale e credibile",
  "Frequenza di pubblicazione stabile",
];
const PUNTI_DEBOLI = [
  "Copertura geografica limitata",
  "Reach in calo nelle ultime settimane",
  "Pubblico probabilmente sotto i 18 anni",
  "Pochi contenuti con call-to-action chiari",
  "Metriche di visualizzazione inferiori ai follower",
  "Frequenza irregolare nelle ultime 4 settimane",
];

const RIASSUNTI = [
  "Profilo solido: contenuti coerenti, pubblico corretto e engagement salutare.",
  "Candidato interessante con buone metriche ma esposizione ancora in crescita.",
  "Ottima affinità tematica; la qualità dei contenuti compensa la dimensione contenuta.",
  "Profilo molto interessante: alta ritenzione e community reattiva ai call-to-action.",
  "Buon potenziale di conversione per promozioni musicali, pubblico in target.",
  "Profilo borderline: metriche discrete ma allineamento al brand da verificare.",
];

const MOTIVAZIONI = [
  "Pubblico coerente con il target e tono adatto alla promozione musicale.",
  "Nicchia allineata e formati compatibili con i placement previsti.",
  "Buona probabilità di adozione organica del suono, community già esposta a contenuti musicali.",
  "Contenuti già orientati alla scoperta musicale; fitting naturale con l'artista.",
];

const BATCHES: Batch[] = [
  { id: "demo-batch-1", batch_reference: "muse-2026-12-03-a", status: "ready" as BatchStatus, total_influencers: 20, submitted_at: daysAgo(6, 3), processed_at: daysAgo(6, 2) },
  { id: "demo-batch-2", batch_reference: "muse-2026-12-06-b", status: "ready" as BatchStatus, total_influencers: 16, submitted_at: daysAgo(3, 5), processed_at: daysAgo(3, 4) },
  { id: "demo-batch-3", batch_reference: "muse-2026-12-08-a", status: "ready" as BatchStatus, total_influencers: 12, submitted_at: daysAgo(1, 2), processed_at: daysAgo(1, 1) },
];

function buildInfluencers(): InfluencerWithEvaluation[] {
  const records: InfluencerWithEvaluation[] = [];
  const batchPlan = [
    { batch: BATCHES[0], count: 20 },
    { batch: BATCHES[1], count: 16 },
    { batch: BATCHES[2], count: 12 },
  ];
  let i = 0;
  for (const plan of batchPlan) {
    for (let k = 0; k < plan.count; k++, i++) {
      // Combinazioni nome+cognome sempre distinte per i 48 profili.
      const nome = NOMI[i % NOMI.length];
      const cognome =
        COGNOMI[(i * 7 + Math.floor(i / NOMI.length) * 13 + 3) % COGNOMI.length];
      const niche = NICHI[(i * 3 + 1) % NICHI.length];
      const platform = PIATTAFORME[i % PIATTAFORME.length];
      const handle = `${nome}.${cognome}`.toLowerCase().replace(/[^a-z.]/g, "");
      const followers = intBetween(8_000, 2_600_000);
      const engagement = Math.round(between(1.2, 9.8) * 10) / 10;
      const score = intBetween(58, 94);

      // Distribuzione degli stati: la maggior parte in attesa
      const statusRoll = rand();
      let approval_status: ApprovalStatus;
      if (statusRoll < 0.6) approval_status = "pending";
      else if (statusRoll < 0.85) approval_status = "accepted";
      else approval_status = "rejected";

      const created = new Date(
        new Date(plan.batch.submitted_at).getTime() + k * 60_000
      ).toISOString();

      records.push({
        id: `demo-inf-${i + 1}`,
        batch_id: plan.batch.id,
        username: handle,
        platform,
        profile_url:
          platform === "tiktok"
            ? `https://www.tiktok.com/@${handle.replace(/\./g, "")}`
            : platform === "instagram"
              ? `https://www.instagram.com/${handle.replace(/\./g, "")}/`
              : `https://www.youtube.com/@${handle.replace(/\./g, "")}`,
        profile_picture: null,
        followers,
        engagement_rate: engagement,
        niche,
        content_description: pick(DESCRIZIONI[niche] ?? DESCRIZIONI.lifestyle),
        approval_status,
        created_at: created,
        reviewed_at:
          approval_status === "pending"
            ? null
            : daysAgo(intBetween(0, 5), intBetween(0, 20)),
        evaluation: {
          id: `demo-eval-${i + 1}`,
          influencer_id: `demo-inf-${i + 1}`,
          score,
          evaluation_summary: pick(RIASSUNTI),
          strengths: [pick(PUNTI_FORZA), pick(PUNTI_FORZA), pick(PUNTI_FORZA)].filter(
            (v, idx, a) => a.indexOf(v) === idx
          ),
          weaknesses: [pick(PUNTI_DEBOLI), pick(PUNTI_DEBOLI)].filter(
            (v, idx, a) => a.indexOf(v) === idx
          ),
          relevance_reason: pick(MOTIVAZIONI),
          created_at: created,
        },
      });
    }
  }
  return records;
}

export const demoInfluencers: InfluencerWithEvaluation[] = buildInfluencers();

export function demoStats(): OverviewStats {
  const total = demoInfluencers.length;
  return {
    total,
    pending: demoInfluencers.filter((i) => i.approval_status === "pending").length,
    accepted: demoInfluencers.filter((i) => i.approval_status === "accepted").length,
    rejected: demoInfluencers.filter((i) => i.approval_status === "rejected").length,
  };
}

export function demoBatches(): BatchWithProgress[] {
  return [...BATCHES]
    .sort((a, b) => b.submitted_at.localeCompare(a.submitted_at))
    .map((b) => {
      const members = demoInfluencers.filter((i) => i.batch_id === b.id);
      return {
        ...b,
        pending: members.filter((m) => m.approval_status === "pending").length,
        accepted: members.filter((m) => m.approval_status === "accepted").length,
        rejected: members.filter((m) => m.approval_status === "rejected").length,
      };
    });
}

export function demoActivity(limit = 25): ActivityEntry[] {
  const entries: ActivityEntry[] = [];
  for (const b of BATCHES) {
    entries.push({
      id: `demo-act-b-${b.id}`,
      influencer_id: null,
      batch_id: b.id,
      user_id: null,
      action: "batch_received",
      previous_status: null,
      new_status: null,
      created_at: b.submitted_at,
      influencer_username: null,
      batch_reference: b.batch_reference,
    });
  }
  for (const inf of demoInfluencers) {
    if (inf.approval_status !== "pending") {
      entries.push({
        id: `demo-act-${inf.id}`,
        influencer_id: inf.id,
        batch_id: inf.batch_id,
        user_id: "demo-admin",
        action: inf.approval_status === "accepted" ? "accepted" : "rejected",
        previous_status: "pending",
        new_status: inf.approval_status,
        created_at: inf.reviewed_at ?? inf.created_at,
        influencer_username: inf.username,
        batch_reference: null,
      });
    }
  }
  return entries
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, limit);
}
