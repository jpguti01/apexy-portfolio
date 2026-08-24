-- ============================================================
-- MIGRATION 20260426_001 — Catalog Fase 2 / Social: content_comments
-- Tabela de comentários polimórfica sobre content_items.
-- Thread de profundidade máxima 1 (comentário + uma resposta), enforced
-- por trigger porque Postgres não expressa "max-depth" em CHECK declarativo.
-- Reusa public.set_updated_at() definido em 20260407_001_initial_schema.sql.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.content_comments (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_id          UUID NOT NULL REFERENCES public.content_items(id) ON DELETE CASCADE,
  profile_id          UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  parent_comment_id   UUID REFERENCES public.content_comments(id) ON DELETE CASCADE,
  body                TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 1500),
  hidden_at           TIMESTAMPTZ,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RLS habilitado já aqui (deny-by-default) — policies vêm em 20260426_003_catalog_social_rls.
-- Sem isso, a janela entre esta migration e a próxima exporia a tabela inteira pra anon/authenticated
-- (porque os GRANTs abaixo só ganham efeito real quando há policies que aprovem o acesso).
ALTER TABLE public.content_comments ENABLE ROW LEVEL SECURITY;

-- Listagem por conteúdo (ordem cronológica reversa) ignora ocultos pra hot path
-- de leitura pública. Index parcial mantém o B-tree enxuto.
CREATE INDEX IF NOT EXISTS idx_content_comments_content_created
  ON public.content_comments(content_id, created_at DESC) WHERE hidden_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_content_comments_profile
  ON public.content_comments(profile_id);

-- Trigger: rejeita inserts (e updates de parent_comment_id) cujo parent já é uma resposta.
-- WHY: Postgres não tem CHECK que consulte outra linha da mesma tabela.
-- search_path fixo evita ataques de schema-shadowing (hygiene Supabase advisor).
CREATE OR REPLACE FUNCTION public.enforce_comment_depth_one()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.parent_comment_id IS NOT NULL AND
     EXISTS (
       SELECT 1
         FROM public.content_comments
        WHERE id = NEW.parent_comment_id
          AND parent_comment_id IS NOT NULL
     )
  THEN
    RAISE EXCEPTION 'comment_depth_exceeded';
  END IF;
  RETURN NEW;
END $$;

-- INSERT + UPDATE OF parent_comment_id: defense-in-depth contra mutação via service role
-- ou path admin que pudesse promover um comment a depth=2.
DROP TRIGGER IF EXISTS trg_comments_depth_one ON public.content_comments;
CREATE TRIGGER trg_comments_depth_one
  BEFORE INSERT OR UPDATE OF parent_comment_id ON public.content_comments
  FOR EACH ROW EXECUTE FUNCTION public.enforce_comment_depth_one();

-- Reusa public.set_updated_at() (declarada em 20260407_001_initial_schema.sql).
DROP TRIGGER IF EXISTS trg_content_comments_updated_at ON public.content_comments;
CREATE TRIGGER trg_content_comments_updated_at
  BEFORE UPDATE ON public.content_comments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- GRANTs explícitos. Lição da Fase 1 (20260424_004_fix_feature_flags_select_grant.sql):
-- policies RLS sem GRANT correspondente fazem o cliente receber resultado vazio.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.content_comments TO authenticated;
GRANT SELECT ON public.content_comments TO anon;
