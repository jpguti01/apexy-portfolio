-- ============================================================
-- MIGRATION 007 — Creator profiles (minimal) + feature flags
-- Fase 1 usa só handle/bio; rank/xp virão na Fase 2
-- ============================================================

CREATE TABLE IF NOT EXISTS public.creator_profiles (
  profile_id        UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  handle            TEXT UNIQUE NOT NULL
                      CHECK (handle ~ '^[a-z0-9_]{3,20}$'),
  bio               TEXT CHECK (bio IS NULL OR length(bio) <= 280),
  rank              TEXT NOT NULL DEFAULT 'iniciante'
                      CHECK (rank IN ('iniciante','construtor','autoridade','apice')),
  xp                INT NOT NULL DEFAULT 0,
  profile_public    BOOLEAN NOT NULL DEFAULT true,
  ranking_opt_out   BOOLEAN NOT NULL DEFAULT false,
  links             JSONB NOT NULL DEFAULT '[]',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_creator_profiles_rank
  ON public.creator_profiles(rank, xp DESC);

-- Feature flags
CREATE TABLE IF NOT EXISTS public.feature_flags (
  key                TEXT PRIMARY KEY,
  enabled_globally   BOOLEAN NOT NULL DEFAULT false,
  rollout_pct        INT NOT NULL DEFAULT 0 CHECK (rollout_pct BETWEEN 0 AND 100),
  overrides_profile_ids UUID[] NOT NULL DEFAULT '{}',
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.feature_flags (key, enabled_globally, rollout_pct)
VALUES ('catalog_enabled', false, 0)
ON CONFLICT (key) DO NOTHING;
