-- T15b — Knowledge Base scaffold (RAG pra Apex IA).
--
-- Habilita extensão pg_vector e cria tabela base. NÃO popula nada — primeiro
-- precisa decidir provedor de embedding (OpenAI text-embedding-3-small,
-- Cohere, Voyage). Quando decidido, criar migration de seed e populate.
--
-- Status: SCAFFOLD. Ainda não usado em runtime (api/nutri não consulta).
-- Próxima sessão: pipeline de embeddings + injeção no system prompt.

-- 1. pg_vector é extensão padrão do Supabase desde 2023, mas defesa em profundidade.
CREATE EXTENSION IF NOT EXISTS vector;

-- 2. Conhecimento curado pela equipe — fatos validados sobre nutrição/treino
--    que o Apex pode citar com segurança. Reduz alucinação.
CREATE TABLE IF NOT EXISTS public.agent_knowledge (
  id BIGSERIAL PRIMARY KEY,
  topic TEXT NOT NULL,
  content TEXT NOT NULL,
  -- 1536 = dimensão de OpenAI text-embedding-3-small / ada-002.
  -- Trocar para 768 se usar Voyage/Cohere reduzido.
  embedding vector(1536),
  tier_visibility TEXT[] NOT NULL DEFAULT ARRAY['free', 'pro', 'master'],
  source_url TEXT,
  validated_by UUID REFERENCES public.profiles(id),
  validated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index HNSW para busca por similaridade (cosseno).
-- Cria condicionalmente — pode falhar em versões antigas do pg_vector.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'vector') THEN
    EXECUTE 'CREATE INDEX IF NOT EXISTS agent_knowledge_embedding_idx
      ON public.agent_knowledge USING hnsw (embedding vector_cosine_ops)';
  END IF;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'HNSW index creation skipped: %', SQLERRM;
END $$;

CREATE INDEX IF NOT EXISTS agent_knowledge_topic_idx
  ON public.agent_knowledge (topic);

-- RLS: leitura pública pra anon+authenticated; só admin escreve.
ALTER TABLE public.agent_knowledge ENABLE ROW LEVEL SECURITY;

CREATE POLICY "agent_knowledge_select_all"
  ON public.agent_knowledge
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "agent_knowledge_admin_write"
  ON public.agent_knowledge
  FOR ALL
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');

-- 3. Cache semântico de respostas (T15c).
--    Antes de chamar Claude, busca por similaridade > 0.92 e retorna cached.
--    Reduz custo drasticamente em perguntas factuais recorrentes.
CREATE TABLE IF NOT EXISTS public.agent_response_cache (
  id BIGSERIAL PRIMARY KEY,
  query_hash TEXT NOT NULL UNIQUE,
  query_normalized TEXT NOT NULL,
  embedding vector(1536),
  response TEXT NOT NULL,
  hit_count INT NOT NULL DEFAULT 0,
  ttl_until TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS agent_response_cache_ttl_idx
  ON public.agent_response_cache (ttl_until);

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'vector') THEN
    EXECUTE 'CREATE INDEX IF NOT EXISTS agent_response_cache_embedding_idx
      ON public.agent_response_cache USING hnsw (embedding vector_cosine_ops)';
  END IF;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'HNSW index creation skipped: %', SQLERRM;
END $$;

ALTER TABLE public.agent_response_cache ENABLE ROW LEVEL SECURITY;

-- Sem policy = bloqueado. Só service role escreve/lê (fluxo do api/nutri).

COMMENT ON TABLE public.agent_knowledge IS
  'T15b SCAFFOLD: knowledge base curada pra RAG no Apex IA. Não populado.
  Próxima sessão: pipeline de embeddings + injeção no system prompt.';

COMMENT ON TABLE public.agent_response_cache IS
  'T15c SCAFFOLD: cache semântico de respostas. Não usado em runtime ainda.
  Próxima sessão: lookup pré-Claude por similaridade > 0.92.';
