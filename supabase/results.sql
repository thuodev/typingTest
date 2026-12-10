-- TypeFlow per-user results, synced from the browser.
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Afterwards the app inserts each finished test and pulls history on sign-in.
-- Row Level Security means every signed-in user can ONLY see/modify their
-- own rows, even though the anon/publishable key is public.

create table if not exists public.results (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid()
              references auth.users (id) on delete cascade,
  -- Client-side finish time (ms since epoch). Used to dedupe local/cloud.
  timestamp   bigint not null,
  mode        text,
  duration    integer,
  wpm         numeric,
  raw_wpm     numeric,
  accuracy    numeric,
  consistency numeric,
  chars       jsonb,
  created_at  timestamptz not null default now(),
  unique (user_id, timestamp)
);

create index if not exists results_user_timestamp_idx
  on public.results (user_id, timestamp desc);

alter table public.results enable row level security;

-- Idempotent policies (drop first so re-running the file is safe).
drop policy if exists "own results select" on public.results;
drop policy if exists "own results insert" on public.results;
drop policy if exists "own results delete" on public.results;

create policy "own results select" on public.results
  for select to authenticated
  using (auth.uid() = user_id);

create policy "own results insert" on public.results
  for insert to authenticated
  with check (auth.uid() = user_id);

create policy "own results delete" on public.results
  for delete to authenticated
  using (auth.uid() = user_id);

-- Table-level privileges are required in addition to RLS policies:
-- without these, PostgREST rejects signed-in queries with 42501
-- (permission denied) before any policy is evaluated.
grant select, insert, update, delete on public.results to authenticated;
