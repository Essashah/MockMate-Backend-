-- RAG library: open-licensed sources, embedded chunks, and staff-only similarity search.
-- Embedding model is voyage-3.5 at 1024 dimensions. Changing either requires a new migration
-- and a full re-embed; mixed dimensions cannot share this column.

create table public.sources (
  id uuid primary key default gen_random_uuid(),
  -- Null means the source is useful for every subject.
  subject_id uuid references public.subjects (id) on delete set null,
  title text not null,
  author text,
  license text not null,
  attribution text not null,
  url text,
  -- Hash of the extracted text. Re-ingest replaces chunks only when this changes.
  content_hash text not null,
  created_at timestamptz not null default now(),
  unique (title, license)
);

create table public.source_chunks (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.sources (id) on delete cascade,
  content text not null,
  section text,
  embedding extensions.vector(1024) not null,
  tokens integer not null check (tokens > 0),
  content_hash text not null,
  created_at timestamptz not null default now(),
  unique (source_id, content_hash)
);

create index source_chunks_source_id_idx on public.source_chunks (source_id);
create index source_chunks_embedding_idx
  on public.source_chunks
  using hnsw (embedding extensions.vector_cosine_ops);

alter table public.sources enable row level security;
alter table public.source_chunks enable row level security;

-- Writes go through the secret key (ingest script). Staff may read; students may not.
revoke all on public.sources, public.source_chunks from anon, authenticated;
grant select on public.sources, public.source_chunks to authenticated;

create policy "Staff read sources"
  on public.sources for select to authenticated
  using ((select private.is_staff()));

create policy "Staff read source chunks"
  on public.source_chunks for select to authenticated
  using ((select private.is_staff()));

-- security invoker: the caller's RLS applies, so a student gets no rows even if they call this.
create or replace function public.match_chunks(
  query_embedding extensions.vector(1024),
  match_count integer default 5,
  filter_subject_id uuid default null
)
returns table (
  id uuid,
  source_id uuid,
  title text,
  attribution text,
  section text,
  content text,
  similarity double precision
)
language sql
stable
security invoker
set search_path = public, extensions
as $$
  select
    c.id,
    c.source_id,
    s.title,
    s.attribution,
    c.section,
    c.content,
    (1 - (c.embedding <=> query_embedding))::double precision as similarity
  from public.source_chunks c
  join public.sources s on s.id = c.source_id
  where filter_subject_id is null
     or s.subject_id is null
     or s.subject_id = filter_subject_id
  order by c.embedding <=> query_embedding
  limit greatest(1, least(coalesce(match_count, 5), 20));
$$;

revoke all on function public.match_chunks(extensions.vector, integer, uuid) from public;
grant execute on function public.match_chunks(extensions.vector, integer, uuid) to authenticated;