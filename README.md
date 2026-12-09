# SFReach

Revisione e approvazione degli influencer scoperti da [MuseAI](https://shortfriend.it), nel cuore dell'ecosistema Short Friend Entertainment.

MuseAI scopre e valuta i profili; un amministratore li esamina in SFReach e decide chi
accettare. Semplice, veloce, con l'identità visiva Short Friend.

## Avvio rapido

```bash
npm install
npm run dev
```

Configurazione completa (Supabase, schema, seed, integrazione MuseAI): **[SETUP.md](SETUP.md)**.
Specifica del prodotto: `OUTREACH.MD`.

## Stack

- Next.js (App Router) + TypeScript + Tailwind CSS v4
- shadcn/ui + Lucide — componenti e icone
- Supabase — database PostgreSQL, autenticazione, RLS
- Deployment target: Vercel

## Struttura

```
src/app/(dashboard)/     Panoramica, Influencer (protette da auth)
src/app/login/           Accesso amministratori
src/app/api/             Endpoint (ingestione MuseAI, letture, PATCH stato)
src/components/          Shell, tabella influencer, drawer, componenti dashboard
src/lib/                 Tipi, repository dati (Supabase o demo), schema MuseAI
supabase/schema.sql      Schema database (da eseguire nel SQL Editor)
scripts/seed.mjs         Seed di prova via API di ingestione
```
