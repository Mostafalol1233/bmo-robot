-- BMO Brain: documents, lore and conversation memory.
-- Run in the Supabase SQL Editor (same manual step as migration 0001).
create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

-- ---------- PDF / document assistant ----------
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner text not null default 'public',
  page_count integer not null default 0,
  chunk_count integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.document_chunks (
  id bigint generated always as identity primary key,
  document_id uuid not null references public.documents(id) on delete cascade,
  content text not null,
  page integer,
  chunk_index integer not null default 0
);

create index if not exists document_chunks_doc_idx on public.document_chunks(document_id);
create index if not exists document_chunks_content_trgm on public.document_chunks using gin (content gin_trgm_ops);

-- ---------- Adventure Time lore ----------
create table if not exists public.lore_chunks (
  id bigint generated always as identity primary key,
  title text not null default 'Adventure Time',
  kind text not null default 'lore',
  content text not null,
  source_url text,
  metadata jsonb
);

create index if not exists lore_chunks_kind_idx on public.lore_chunks(kind);
create index if not exists lore_chunks_content_trgm on public.lore_chunks using gin (content gin_trgm_ops);

create table if not exists public.lore_images (
  id text primary key,
  title text,
  url text not null,
  source_url text,
  kind text not null default 'character',
  created_at timestamptz not null default now()
);

-- ---------- Conversation memory ----------
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  owner text not null default 'public',
  title text,
  created_at timestamptz not null default now()
);

create table if not exists public.messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

-- ---------- Security ----------
alter table public.documents enable row level security;
alter table public.document_chunks enable row level security;
alter table public.lore_chunks enable row level security;
alter table public.lore_images enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;

-- Everyone may read shared documents and all lore. Writes go through the
-- server with SUPABASE_SERVICE_ROLE_KEY, which bypasses RLS.
drop policy if exists "public read shared documents" on public.documents;
create policy "public read shared documents" on public.documents
  for select using (owner = 'public');

drop policy if exists "public read lore" on public.lore_chunks;
create policy "public read lore" on public.lore_chunks for select using (true);

drop policy if exists "public read lore images" on public.lore_images;
create policy "public read lore images" on public.lore_images for select using (true);
