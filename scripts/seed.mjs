#!/usr/bin/env node
/**
 * Seed SFReach: invia 3 batch / ~48 influencer con valutazioni MuseAI
 * attraverso POST /api/batches — lo stesso percorso usato da MuseAI.
 *
 * Uso: avvia prima il dev server (`npm run dev`), poi `npm run seed`.
 * Richiede SUPABASE_SECRET_KEY e MUSE_API_KEY in .env.local e lo schema applicato.
 */

import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(process.cwd());
const BASE = process.env.SEED_URL ?? "http://localhost:3000";

/** Legge le variabili da .env.local (parse minimale). */
function loadEnvLocal() {
  try {
    const raw = readFileSync(resolve(ROOT, ".env.local"), "utf8");
    for (const line of raw.split("\n")) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && process.env[m[1]] === undefined) {
        process.env[m[1]] = m[2].trim();
      }
    }
  } catch {
    // .env.local assente: usa le variabili d'ambiente correnti.
  }
}
loadEnvLocal();

function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261209);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const between = (min, max) => min + rand() * (max - min);
const intBetween = (min, max) => Math.floor(between(min, max + 1));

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
const PIATTAFORME = ["tiktok", "tiktok", "tiktok", "instagram", "instagram", "youtube"];

const FORZA = [
  "Engagement sopra la media della nicchia",
  "Community affezionata e reattiva",
  "Ottima ritenzione nei primi 3 secondi",
  "Uso efficace dei suoni trending",
  "Estetica coerente con il brand",
  "Alto tasso di salvataggi e condivisioni",
];
const DEBOLE = [
  "Copertura geografica limitata",
  "Reach in calo nelle ultime settimane",
  "Pubblico probabilmente sotto i 18 anni",
  "Pochi contenuti con call-to-action chiari",
  "Frequenza irregolare di pubblicazione",
];

function unique(arr) {
  return [...new Set(arr)];
}

function buildInfluencers(count, offset) {
  const list = [];
  for (let k = 0; k < count; k++) {
    const i = offset + k;
    const nome = NOMI[i % NOMI.length];
    const cognome =
      COGNOMI[(i * 7 + Math.floor(i / NOMI.length) * 13 + 3) % COGNOMI.length];
    const niche = NICHI[(i * 3 + 1) % NICHI.length];
    const platform = PIATTAFORME[i % PIATTAFORME.length];
    const handle = `${nome}.${cognome}`.toLowerCase().replace(/[^a-z.]/g, "");
    list.push({
      username: handle,
      platform,
      profile_url:
        platform === "tiktok"
          ? `https://www.tiktok.com/@${handle.replace(/\./g, "")}`
          : platform === "instagram"
            ? `https://www.instagram.com/${handle.replace(/\./g, "")}/`
            : `https://www.youtube.com/@${handle.replace(/\./g, "")}`,
      followers: intBetween(8_000, 2_600_000),
      engagement_rate: Math.round(between(1.2, 9.8) * 10) / 10,
      niche,
      content_description: `Contenuti ${niche} in formato verticale, tono diretto e presenza in camera credibile.`,
      evaluation: {
        score: intBetween(58, 94),
        evaluation_summary: pick([
          "Profilo solido: contenuti coerenti, pubblico corretto e engagement salutare.",
          "Candidato interessante con buone metriche ma esposizione ancora in crescita.",
          "Ottima affinità tematica; la qualità dei contenuti compensa la dimensione contenuta.",
          "Profilo molto interessante: alta ritenzione e community reattiva ai call-to-action.",
        ]),
        strengths: unique([pick(FORZA), pick(FORZA), pick(FORZA)]),
        weaknesses: unique([pick(DEBOLE), pick(DEBOLE)]),
        relevance_reason:
          "Pubblico coerente con il target e tono adatto alla promozione musicale.",
      },
    });
  }
  return list;
}

const PAYLOADS = [
  { batch_reference: "muse-seed-12-03-a", influencers: buildInfluencers(20, 0) },
  { batch_reference: "muse-seed-12-06-b", influencers: buildInfluencers(16, 20) },
  { batch_reference: "muse-seed-12-08-a", influencers: buildInfluencers(12, 36) },
];

const apiKey = process.env.MUSE_API_KEY;
if (!apiKey) {
  console.error("✗ MUSE_API_KEY non impostata (in .env.local o ambiente).");
  process.exit(1);
}

let failures = 0;
for (const payload of PAYLOADS) {
  const res = await fetch(`${BASE}/api/batches`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": apiKey },
    body: JSON.stringify(payload),
  });
  const body = await res.json().catch(() => null);
  if (res.status === 201) {
    console.log(`✓ ${payload.batch_reference}: ${body.total_influencers} influencer (batch ${body.batch_id})`);
  } else if (res.status === 409) {
    console.log(`• ${payload.batch_reference}: già esistente (${body.batch_id}) — saltato`);
  } else {
    failures++;
    console.error(`✗ ${payload.batch_reference}: HTTP ${res.status}`, body);
  }
}

if (failures > 0) {
  console.error(`\nSeed completato con ${failures} errori.`);
  process.exit(1);
}
console.log("\nSeed completato. Apri /influencers per revisionare i profili.");
