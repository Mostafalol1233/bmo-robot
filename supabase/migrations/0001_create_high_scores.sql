-- One-time setup for cloud best-scores.
-- Run this in Supabase dashboard -> SQL Editor, or via:
--   supabase db push  (if you have the CLI logged in to project qdtpuiogtnmvnsekzpwyt)
-- service_role keys can NOT run DDL, so you must do this interactively.

create table if not exists public.high_scores (
  game text primary key,
  score integer not null default 0,
  updated_at timestamptz default now()
);

alter table public.high_scores enable row level security;

drop policy if exists "public read" on public.high_scores;
create policy "public read" on public.high_scores for select using (true);

drop policy if exists "public write" on public.high_scores;
create policy "public write" on public.high_scores for insert with check (true);

drop policy if exists "public update" on public.high_scores;
create policy "public update" on public.high_scores for update using (true) with check (true);
