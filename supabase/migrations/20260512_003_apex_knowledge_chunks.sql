-- Knowledge base do Apex em chunks com embeddings pra busca semântica.
--
-- O bundle de protocolos clínicos (src/lib/apex/doctor/knowledge/protocols/*.md)
-- foi originalmente acessado via keyword match no MVP. Esta migration adiciona
-- pgvector + HNSW index pra busca semântica de verdade.
--
-- Indexação rodada via `node scripts/index-apex-knowledge.mjs`. Script idempotente:
-- compara content_hash, só re-embeda chunks que mudaram.

create table if not exists apex_knowledge_chunks (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  chunk_idx int not null,
  title text not null,
  category text not null,
  tags text[] not null default '{}',
  level text not null,
  sources text[] not null default '{}',
  content text not null,
  content_hash text not null,
  embedding vector(1536),
  created_at timestamptz not null default now(),
  unique(slug, chunk_idx)
);

create index if not exists apex_knowledge_chunks_slug_idx on apex_knowledge_chunks (slug);
create index if not exists apex_knowledge_chunks_category_idx on apex_knowledge_chunks (category);

create index if not exists apex_knowledge_chunks_embedding_idx
  on apex_knowledge_chunks using hnsw (embedding vector_cosine_ops)
  with (m = 16, ef_construction = 64);

alter table apex_knowledge_chunks enable row level security;

create policy "knowledge_chunks_public_read"
  on apex_knowledge_chunks
  for select
  to authenticated
  using (true);

create or replace function match_apex_knowledge(
  query_embedding vector(1536),
  match_threshold float default 0.4,
  match_limit int default 5
)
returns table (
  id uuid,
  slug text,
  title text,
  category text,
  tags text[],
  level text,
  sources text[],
  content text,
  similarity float
)
language sql stable
security definer
set search_path = public
as $$
  select
    k.id,
    k.slug,
    k.title,
    k.category,
    k.tags,
    k.level,
    k.sources,
    k.content,
    1 - (k.embedding <=> query_embedding) as similarity
  from apex_knowledge_chunks k
  where k.embedding is not null
    and 1 - (k.embedding <=> query_embedding) >= match_threshold
  order by k.embedding <=> query_embedding asc
  limit match_limit;
$$;

grant execute on function match_apex_knowledge to authenticated;

comment on table apex_knowledge_chunks is
  'Knowledge base do Apex: protocolos clínicos curados em chunks com embeddings pra busca semântica.';
