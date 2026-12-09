# SFReach — Setup

Guida rapida per collegare SFReach al tuo progetto Supabase e per integrare MuseAI.

---

## 1. Applica lo schema del database (una sola volta)

1. Apri [supabase.com/dashboard](https://supabase.com/dashboard) → progetto `klvqghqgfjuaxxnruhtu`.
2. Vai su **SQL Editor → New query**.
3. Incolla tutto il contenuto di `supabase/schema.sql` e premi **Run**.

Vengono create le tabelle `batches`, `influencers`, `evaluations`, `activity_logs` con indici e Row Level Security.

## 2. Crea l'utente amministratore

1. Vai su **Authentication → Users → Add user**.
2. Inserisci email e password (lascia "Auto Confirm User" attivo per uso interno).
3. Salva: questo account potrà accedere a [http://localhost:3000](http://localhost:3000).

## 3. Completa `.env.local`

Il file `.env.local` è già precompilato con URL e chiave publishable. Mancano due valori:

| Variabile | Dove si trova | A cosa serve |
|---|---|---|
| `SUPABASE_SECRET_KEY` | Dashboard → **Project Settings → API keys** → chiave `sb_secret_…` (o la `service_role` legacy) | Operazioni trusted lato server (lettura dati, ingestione MuseAI). Bypassa RLS. **Mai nel browser.** |
| `MUSE_API_KEY` | sceglila tu (es. `openssl rand -hex 32`) | Autenticazione server-to-server di MuseAI su `POST /api/batches` |

## 4. Popola il database e accedi

```bash
npm run dev     # avvia il server
npm run seed    # invia 3 batch di prova (~48 influencer) via POST /api/batches
```

Poi apri [http://localhost:3000](http://localhost:3000) ed effettua l'accesso con le credenziali del passo 2.

---

## Modalità demo (opzionale)

Con `DEMO_MODE=1` in `.env.local` l'app usa ~48 profili dimostrativi in memoria, senza
toccare il database reale e senza autenticazione. Utile per mostrare l'interfaccia.
Rimuovi la variabile per tornare ai dati reali.

---

## Integrazione MuseAI

Endpoint di ingestione: `POST /api/batches`

- Header: `x-api-key: <MUSE_API_KEY>` e `Content-Type: application/json`
- Il payload viene validato con Zod: campi mancanti o tipi errati → `422`
  (i campi extra, es. `campaign`, vengono ignorati in sicurezza)
- API key errata o assente → `401`
- `batch_reference` già esistente → `409` (idempotente)
- Username già presente per la stessa piattaforma → le statistiche e la valutazione
  vengono **aggiornate**, la decisione di revisione precedente è **preservata**

Lettura delle decisioni (feedback per MuseAI): `GET /api/batches/<batch_id>`

- Stesso header `x-api-key` (o sessione amministratore)
- Restituisce lo stato del batch (`pending`/`accepted`/`rejected` per conteggio) e,
  per ogni influencer, `approval_status` + `reviewed_at` + `evaluation_score`
- `batch_id` è quello restituito dalla POST di ingestione (HTTP 201)
- Da interrogare quando serve (polling leggero, non più di qualche volta al minuto)

### Esempio payload

```json
{
  "batch_reference": "muse-2026-12-09-a",
  "influencers": [
    {
      "username": "giulia.rinaldi",
      "platform": "tiktok",
      "profile_url": "https://www.tiktok.com/@giuliarinaldi",
      "profile_picture": "https://…/avatar.jpg",
      "followers": 154000,
      "engagement_rate": 6.4,
      "niche": "musica",
      "content_description": "Cover e snippet originali…",
      "evaluation": {
        "score": 86,
        "evaluation_summary": "Profilo solido…",
        "strengths": ["Community reattiva", "Buona ritenzione"],
        "weaknesses": ["Reach in calo"],
        "relevance_reason": "Pubblico coerente con il target"
      }
    }
  ]
}
```

### Test rapido

```bash
curl -X POST http://localhost:3000/api/batches \
  -H "Content-Type: application/json" \
  -H "x-api-key: $MUSE_API_KEY" \
  -d @payload.json
```

---

## Riferimenti

- Specifica completa del prodotto: `OUTREACH.MD`
- Schema database: `supabase/schema.sql`
- Identità visiva: palette Short Friend (in `src/app/globals.css`), logo in `public/logo-white.svg` (fondi scuri) e `public/logo.svg`
