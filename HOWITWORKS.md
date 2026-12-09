# Come funziona SFReach — Spiegazione completa

Il ciclo completo tra **MuseAI** (discovery) e **SFReach** (revisione umana), incluso esattamente come Muse parla con le API **senza login**, e come funziona l'accesso alla dashboard.

---

## 1. Il quadro generale

```
┌─────────┐   1. invia il batch       ┌──────────┐   3. revisita nel browser   ┌─────────┐
│  MuseAI │ ────────────────────────▶ │ SFReach  │ ◀────────────────────────── │ Admin   │
│ (agente)│   POST /api/batches      │ + Supabase│    login (email/password)  │ (umano) │
│         │   x-api-key (no login)   │          │                            └─────────┘
│         │                          │          │   4. accetta / rifiuta ogni influencer
│         │   2. legge le decisioni  │          │      → salvate + registrate
└─────────┘ ◀─────────────────────── └──────────┘
             GET /api/batches/<id>
             x-api-key (no login)
```

1. MuseAI termina una run di discovery (~50 influencer valutati) e li **invia** a SFReach.
2. Quando vuole un riscontro, MuseAI **recupera** le decisioni — stessa API key, nessun login.
3. L'admin apre la dashboard nel browser, effettua l'accesso e accetta/rifiuta ogni profilo.
4. Ogni decisione viene salvata in Postgres e registrata nel log attività (chi, quando, da → a).

Muse non tocca mai il database direttamente. Tutto passa dalle API di SFReach.

---

## 2. Come funziona l'accesso alle API "senza login"

### Il meccanismo: un segreto condiviso in un header

Nelle API non è coinvolto alcun account utente. Invece, MuseAI e SFReach condividono
una chiave segreta. Con ogni richiesta Muse invia:

```
x-api-key: ‹MUSE_API_KEY — vedi .env.local o le variabili d'ambiente Vercel›
```

Il route handler di SFReach la confronta con la variabile d'ambiente `MUSE_API_KEY`:

- **Corrisponde** → la richiesta è affidabile come MuseAI. Nessuna sessione, nessun cookie, nessun utente.
- **Manca o è sbagliata** → `401 Unauthorized`, e non viene letto altro.

È l'autenticazione **server-to-server** standard: entrambe le parti conservano lo
stesso segreto (Muse nelle sue istruzioni/config, SFReach in `.env.local` e nelle
variabili d'ambiente di Vercel). Non appare mai in un URL e viene verificata solo
sul server — il browser non la riceve mai.

### Invio — `POST /api/batches`

Body (validato con Zod):

```json
{
  "batch_reference": "muse-2026-12-10-a",     // univoco per run
  "influencers": [
    {
      "username": "giulia.rinaldi",
      "platform": "tiktok",
      "profile_url": "https://www.tiktok.com/@giuliarinaldi",
      "followers": 154000,
      "engagement_rate": 6.4,
      "niche": "musica",
      "content_description": "…",
      "evaluation": {
        "score": 86,
        "evaluation_summary": "…",
        "strengths": ["…"],
        "weaknesses": ["…"],
        "relevance_reason": "…"
      }
    }
  ]
}
```

Cosa fa SFReach, passo per passo:

1. **Controllo auth** — `x-api-key` deve corrispondere, altrimenti `401`.
2. **Validazione** — Zod controlla ogni campo (tipi, range, formato URL). Qualsiasi errore → `422` con i dettagli esatti. I campi extra sconosciuti (es. un vecchio oggetto `campaign`) vengono rimossi in sicurezza, non rifiutati.
3. **Idempotenza** — se questa `batch_reference` esiste già → `409` con il `batch_id` esistente. Muse può riprovare senza paura dopo un errore di rete: la stessa reference non viene mai salvata due volte.
4. **Salvataggio batch** — una riga in `batches` (stato `processing` → `ready` a fine elaborazione).
5. **Upsert degli influencer** — in caso di conflitto `(platform, username)`: le **statistiche e la valutazione del profilo vengono aggiornate**, ma la precedente decisione di accettazione/rifiuto dell'admin è **preservata**.
6. **Salvataggio valutazioni** — una riga per influencer in `evaluations`.
7. **Log** — una voce `batch_received` in `activity_logs`.
8. **Risposta** `201` con `{ batch_id, total_influencers }` — Muse conserva quel `batch_id`.

### Lettura delle decisioni — `GET /api/batches/<batch_id>`

Stesso header `x-api-key`, nessun login. Risposta:

```json
{
  "batch": {
    "batch_reference": "muse-test-001",
    "status": "ready",
    "total_influencers": 1,
    "pending": 0, "accepted": 0, "rejected": 1
  },
  "influencers": [
    {
      "username": "muse.connect.test",
      "platform": "tiktok",
      "approval_status": "rejected",
      "reviewed_at": "2026-12-09T22:36:18Z",
      "evaluation_score": 73
    }
  ]
}
```

`approval_status` è la decisione dell'admin: `pending` (non ancora revisionato), `accepted` o `rejected`. Muse confronta i profili accettati con quelli rifiutati per capire cosa vuole l'admin e affina la run di discovery successiva. Così si chiude il cerchio del feedback.

### Codici di risposta (entrambi gli endpoint)

| Codice | Significato |
|---|---|
| 201 | Batch creato |
| 200 | Lettura riuscita |
| 401 | API key mancante/sbagliata (o nessuna sessione) |
| 404 | Batch id non trovato |
| 409 | `batch_reference` duplicata — già ricevuta, non riprovare |
| 422 | Payload non valido (dettagli in `issues`) |
| 503 | Database non inizializzato |

---

## 3. Come funziona il login via browser (per gli umani — e per il browser di Muse)

Quando una **persona** (tu, o Muse col suo browser) apre https://sfreach.vercel.app:

1. Il form di login chiama Supabase Auth (`signInWithPassword`) con email + password.
2. Supabase imposta **cookie di sessione** (rinnovati dal middleware a ogni richiesta).
3. Ogni pagina della dashboard richiede una sessione valida — altrimenti vieni rimandato a `/login`.
4. I clic su accetta/rifiuta vanno a `PATCH /api/influencers/<id>/status`, che richiede
   anch'esso la sessione. Ogni decisione scrive il nuovo stato, `reviewed_at`, e una
   riga in `activity_logs` con **chi** ha deciso.

Muse ha un suo account per questo (`muse@shortfriend.it`) — utile per sfogliare la
tabella a vista. L'API key resta la via migliore per le macchine: JSON strutturato,
niente cookie, niente clic.

---

## 4. Modello di sicurezza — chi può fare cosa

| Chi | Può fare | Perché |
|---|---|---|
| Internet anonimo | **Nulla** | Tutte le route della dashboard rimandano a `/login`; tutte le route API richiedono la key o una sessione; la RLS del database nega l'accesso anonimo a ogni tabella. |
| Chiave publishable (pubblica) | Nulla da sola | Identifica solo il progetto Supabase per le richieste di auth; la RLS blocca comunque l'accesso ai dati senza sessione. |
| MuseAI con `x-api-key` | Inviare batch + rileggere le decisioni | Solo due endpoint la accettano; tutto il resto la rifiuta comunque. |
| Utente loggato (tu, l'account browser di Muse) | Dashboard completa: sfogliare, accettare, rifiutare | La RLS dà pieno accesso agli autenticati; ogni decisione è loggata con lo user id. |
| `SUPABASE_SECRET_KEY` | Accesso completo al database | Vive **solo** sul server (`.env.local` / env di Vercel). Usata dai route handler di SFReach per leggere/scrivere i dati. Mai condivisa, mai inviata a un browser. |

Esistono due segreti distinti e non sono intercambiabili:

- `MUSE_API_KEY` — la "chiave della porta d'ingresso" per i due endpoint di integrazione.
- `SUPABASE_SECRET_KEY` — la "chiave master" dell'intero database. Solo server. Non metterla mai in Muse, in un browser o in una chat che non controlli.

---

## 5. Riferimento rapido

- Dashboard: **https://sfreach.vercel.app** (login richiesto)
- Invio batch: `POST https://sfreach.vercel.app/api/batches` con `x-api-key`
- Lettura decisioni: `GET https://sfreach.vercel.app/api/batches/<batch_id>` con `x-api-key`
- Account browser di Muse: `muse@shortfriend.it` (gestito in Supabase → Authentication)
- Rotazione della key Muse quando vuoi: cambia `MUSE_API_KEY` in Vercel → redeploy, e aggiorna le istruzioni di Muse. La vecchia key smette immediatamente di funzionare.
