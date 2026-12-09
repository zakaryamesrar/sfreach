-- ============================================================
-- SFReach — schema iniziale
-- Esegui questo file nel SQL Editor di Supabase.
-- ============================================================

create table if not exists public.batches (
  id                uuid primary key default gen_random_uuid(),
  batch_reference   text not null unique,
  status            text not null default 'processing' check (status in ('processing', 'ready', 'error')),
  total_influencers integer not null default 0,
  submitted_at      timestamptz not null default now(),
  processed_at      timestamptz
);

create table if not exists public.influencers (
  id                  uuid primary key default gen_random_uuid(),
  batch_id            uuid not null references public.batches (id) on delete cascade,
  username            text not null,
  platform            text not null check (platform in ('tiktok', 'instagram', 'youtube')),
  profile_url         text not null,
  profile_picture     text,
  followers           bigint not null default 0 check (followers >= 0),
  engagement_rate     numeric(5, 2) not null default 0 check (engagement_rate >= 0),
  niche               text not null default 'lifestyle',
  content_description text,
  approval_status     text not null default 'pending' check (approval_status in ('pending', 'accepted', 'rejected')),
  created_at          timestamptz not null default now(),
  reviewed_at         timestamptz,
  unique (platform, username)
);

create table if not exists public.evaluations (
  id                 uuid primary key default gen_random_uuid(),
  influencer_id      uuid not null references public.influencers (id) on delete cascade,
  score              integer not null check (score between 0 and 100),
  evaluation_summary text not null,
  strengths          text[],
  weaknesses         text[],
  relevance_reason   text,
  created_at          timestamptz not null default now()
);

create table if not exists public.activity_logs (
  id              uuid primary key default gen_random_uuid(),
  influencer_id   uuid references public.influencers (id) on delete set null,
  batch_id        uuid references public.batches (id) on delete set null,
  user_id         uuid,
  action          text not null,
  previous_status text,
  new_status      text,
  created_at      timestamptz not null default now()
);

-- ---------- Indici ----------

create index if not exists influencers_batch_idx on public.influencers (batch_id);
create index if not exists influencers_status_idx on public.influencers (approval_status);
create index if not exists influencers_platform_idx on public.influencers (platform);
create index if not exists influencers_username_idx on public.influencers (lower(username));
create index if not exists evaluations_influencer_idx on public.evaluations (influencer_id);
create index if not exists activity_created_idx on public.activity_logs (created_at desc);
create index if not exists batches_submitted_idx on public.batches (submitted_at desc);

-- ---------- Row Level Security ----------
-- Gli amministratori autenticati (Supabase Auth) possono leggere e scrivere.
-- Le chiavi anonime non vedono nulla. Il service_role (MuseAI) bypassa RLS.

alter table public.batches enable row level security;
alter table public.influencers enable row level security;
alter table public.evaluations enable row level security;
alter table public.activity_logs enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies where tablename = 'batches' and policyname = 'authenticated_full_access'
  ) then
    create policy "authenticated_full_access" on public.batches
      for all to authenticated using (true) with check (true);
  end if;
  if not exists (
    select 1 from pg_policies where tablename = 'influencers' and policyname = 'authenticated_full_access'
  ) then
    create policy "authenticated_full_access" on public.influencers
      for all to authenticated using (true) with check (true);
  end if;
  if not exists (
    select 1 from pg_policies where tablename = 'evaluations' and policyname = 'authenticated_full_access'
  ) then
    create policy "authenticated_full_access" on public.evaluations
      for all to authenticated using (true) with check (true);
  end if;
  if not exists (
    select 1 from pg_policies where tablename = 'activity_logs' and policyname = 'authenticated_full_access'
  ) then
    create policy "authenticated_full_access" on public.activity_logs
      for all to authenticated using (true) with check (true);
  end if;
end $$;
