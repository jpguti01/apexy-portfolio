-- ============================================================
-- MIGRATION 20260426_002 — Catalog Fase 2 / Social: creator_follows + counters
-- Tabela de relação follower→followee + contadores denormalizados em
-- creator_profiles (followers_count, following_count) sincronizados via trigger.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.creator_follows (
  follower_profile_id  UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  followee_profile_id  UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_profile_id, followee_profile_id),
  CHECK (follower_profile_id <> followee_profile_id)
);

-- RLS habilitado já aqui (deny-by-default) — policies vêm em 20260426_003_catalog_social_rls.
-- Sem isso, a janela entre esta migration e a próxima exporia a tabela inteira pra anon/authenticated
-- via os GRANTs abaixo. ENABLE RLS sem policies = nega tudo, que é o estado seguro.
ALTER TABLE public.creator_follows ENABLE ROW LEVEL SECURITY;

-- "Quem segue X?" — leitura por followee, hot path de contagem/listagem em /@handle.
CREATE INDEX IF NOT EXISTS idx_follows_followee
  ON public.creator_follows(followee_profile_id);

-- Feed "Seguindo" pagina por (follower, created_at DESC). Index composto evita sort.
CREATE INDEX IF NOT EXISTS idx_follows_follower_created
  ON public.creator_follows(follower_profile_id, created_at DESC);

-- Contadores denormalizados em creator_profiles. Default 0 + NOT NULL pra simplificar
-- callers (sem coalesce). IF NOT EXISTS torna a migration idempotente em re-runs.
ALTER TABLE public.creator_profiles
  ADD COLUMN IF NOT EXISTS followers_count INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS following_count INT NOT NULL DEFAULT 0;

-- Trigger sincroniza contadores em INSERT/DELETE da tabela creator_follows.
-- WHY search_path fixo: hygiene Supabase advisor — evita ataque de schema-shadowing
-- onde um schema na frente do search_path do caller poderia interceptar `creator_profiles`.
-- WHY GREATEST(x - 1, 0): defesa contra drift (caso contador fique fora-de-fase com a
-- tabela source-of-truth, decremento jamais leva o número pra negativo).
-- WHY UPDATE/TRUNCATE não cobertos: PK é (follower, followee) + created_at é immutável
-- na prática; não há colunas mutáveis cuja mudança devesse mexer em contador.
CREATE OR REPLACE FUNCTION public.sync_follow_counters()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF (TG_OP = 'INSERT') THEN
    UPDATE public.creator_profiles
       SET followers_count = followers_count + 1
     WHERE profile_id = NEW.followee_profile_id;
    UPDATE public.creator_profiles
       SET following_count = following_count + 1
     WHERE profile_id = NEW.follower_profile_id;
    RETURN NEW;
  ELSIF (TG_OP = 'DELETE') THEN
    UPDATE public.creator_profiles
       SET followers_count = GREATEST(followers_count - 1, 0)
     WHERE profile_id = OLD.followee_profile_id;
    UPDATE public.creator_profiles
       SET following_count = GREATEST(following_count - 1, 0)
     WHERE profile_id = OLD.follower_profile_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS trg_follow_counters ON public.creator_follows;
CREATE TRIGGER trg_follow_counters
  AFTER INSERT OR DELETE ON public.creator_follows
  FOR EACH ROW EXECUTE FUNCTION public.sync_follow_counters();

-- GRANTs explícitos. Lição da Fase 1 (20260424_004_fix_feature_flags_select_grant.sql):
-- policies RLS sem GRANT correspondente fazem o cliente receber resultado vazio.
-- SELECT pra anon: /@handle é público e mostra contagem/lista de seguidores agregada.
-- INSERT/DELETE só pra authenticated: anon não cria relação social.
GRANT SELECT ON public.creator_follows TO anon;
GRANT SELECT, INSERT, DELETE ON public.creator_follows TO authenticated;
