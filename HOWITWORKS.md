# How SFReach Works — Full Explanation

The complete loop between **MuseAI** (discovery) and **SFReach** (human review), including exactly how Muse talks to the API **with no login**, and how the dashboard login works.

---

## 1. The big picture

```
┌─────────┐   1. submits batch      ┌──────────┐   3. reviews in browser   ┌─────────┐
│  MuseAI │ ──────────────────────▶ │ SFReach  │ ◀──────────────────────── │ Admin   │
│ (agent) │   POST /api/batches     │ + Supabase│   login (email/password) │ (human) │
│         │   x-api-key (no login)  │          │                          └─────────┘
│         │                         │          │   4. accept / reject per influencer
│         │   2. reads decisions    │          │      → stored + logged
└─────────┘ ◀────────────────────── └──────────┘
             GET /api/batches/<id>
             x-api-key (no login)
```

1. MuseAI finishes a discovery run (~50 evaluated influencers) and **pushes** them to SFReach.
2. Whenever it wants feedback, MuseAI **pulls** the decisions back — same API key, no login.
3. The admin opens the dashboard in a browser, logs in, and accepts/rejects each profile.
4. Every decision is stored in Postgres and recorded in the activity log (who, when, from → to).

Muse never touches the database directly. Everything goes through SFReach's API.

---

## 2. How "no login" API access works

### The mechanism: a shared secret in a header

There is no user account involved in the API. Instead, MuseAI and SFReach share a
secret key. With every request Muse sends:

```
x-api-key: REDACTED-rotated-see-env-local
```

SFReach's route handler compares it against the `MUSE_API_KEY` environment variable:

- **Match** → the request is trusted as MuseAI. No session, no cookie, no user.
- **Missing/wrong** → `401 Unauthorized`, nothing else is even looked at.

This is standard **server-to-server authentication**: both sides keep the same secret
(Muse has it in its instructions/config, SFReach has it in `.env.local` and in
Vercel's environment variables). It never appears in a URL, and it is only checked
on the server — the browser never receives it.

### Submission — `POST /api/batches`

Body (validated with Zod):

```json
{
  "batch_reference": "muse-2026-12-10-a",     // unique per run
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

What SFReach does with it, step by step:

1. **Auth check** — `x-api-key` must match, else `401`.
2. **Validation** — Zod checks every field (types, ranges, URL format). Anything wrong → `422` with the exact issues. Unknown extra fields (e.g. a legacy `campaign` object) are silently stripped, not rejected.
3. **Idempotency** — if this `batch_reference` already exists → `409` with the existing `batch_id`. Muse can retry safely after a network error: the same reference is never stored twice.
4. **Store the batch** — a row in `batches` (status `processing` → `ready` when done).
5. **Upsert influencers** — on conflict `(platform, username)`: the profile's **stats and evaluation are updated**, but the admin's previous accept/reject **decision is preserved**.
6. **Store evaluations** — one row per influencer in `evaluations`.
7. **Log** — an `activity_logs` entry `batch_received`.
8. **Respond** `201` with `{ batch_id, total_influencers }` — Muse saves that `batch_id`.

### Reading decisions back — `GET /api/batches/<batch_id>`

Same `x-api-key` header, no login. Response:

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

`approval_status` is the admin's decision: `pending` (not reviewed yet), `accepted`, or `rejected`. Muse compares accepted vs rejected profiles to learn what the admin wants and refines the next discovery run. This closes the feedback loop.

### Response codes (both endpoints)

| Code | Meaning |
|---|---|
| 201 | Batch created |
| 200 | Read OK |
| 401 | Missing/wrong API key (or no session) |
| 404 | Batch id not found |
| 409 | Duplicate `batch_reference` — already received, do not retry |
| 422 | Payload failed validation (details in `issues`) |
| 503 | Database not initialized |

---

## 3. How the browser login works (for humans — and Muse's browser)

When a **person** (you, or Muse using its browser) opens https://sfreach.vercel.app:

1. The login form calls Supabase Auth (`signInWithPassword`) with email + password.
2. Supabase sets **session cookies** (kept fresh by middleware on every request).
3. Every dashboard page requires a valid session — otherwise you're redirected to `/login`.
4. Accept/reject clicks go to `PATCH /api/influencers/<id>/status`, which also requires
   the session. Each decision writes the new status, `reviewed_at`, and an
   `activity_logs` row with **who** decided.

Muse has its own account for this (`muse@shortfriend.it`) — useful for visually
browsing the table. The API key remains the better path for machines: structured
JSON, no cookies, no clicking.

---

## 4. Security model — who can do what

| Who | Can do | Why |
|---|---|---|
| Anonymous internet | **Nothing** | All dashboard routes redirect to `/login`; all API routes require the key or a session; database RLS denies anon access to every table. |
| Publishable key (public) | Nothing on its own | It only identifies the Supabase project for auth requests; RLS still blocks data access without a session. |
| MuseAI with `x-api-key` | Submit batches + read back decisions | Only two endpoints accept it; everything else still rejects it. |
| Logged-in user (you, Muse's browser account) | Full dashboard: browse, accept, reject | RLS grants authenticated users full access; every decision is logged with the user id. |
| `SUPABASE_SECRET_KEY` | Full database access | Lives **only** on the server (`.env.local` / Vercel env). Used by SFReach's own route handlers to read/write data. Never shared, never sent to a browser. |

Two distinct secrets exist and they are not interchangeable:

- `MUSE_API_KEY` — the "front door key" for the two integration endpoints.
- `SUPABASE_SECRET_KEY` — the "master key" for the whole database. Server-only. Never put this in Muse, a browser, or a chat message you don't control.

---

## 5. Quick reference

- Dashboard: **https://sfreach.vercel.app** (login required)
- Submit batch: `POST https://sfreach.vercel.app/api/batches` with `x-api-key`
- Read decisions: `GET https://sfreach.vercel.app/api/batches/<batch_id>` with `x-api-key`
- Muse browser account: `muse@shortfriend.it` (managed in Supabase → Authentication)
- Rotate the Muse key anytime: change `MUSE_API_KEY` in Vercel → redeploy, and update Muse's instructions. Old key stops working immediately.
