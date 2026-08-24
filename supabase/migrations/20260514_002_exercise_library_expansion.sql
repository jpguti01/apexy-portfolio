-- Exercise Library 3D — Fase 1 (Foundation)
-- Expande exercise_library com 22 colunas pra catálogo 3D + coaching + busca.
-- Aditiva e idempotente: ADD COLUMN IF NOT EXISTS em tudo.

-- Pré-requisito: extensão unaccent (usada pelo backfill 003 pra gerar slug a partir do nome)
CREATE EXTENSION IF NOT EXISTS unaccent;

ALTER TABLE public.exercise_library
  ADD COLUMN IF NOT EXISTS slug              text,
  ADD COLUMN IF NOT EXISTS primary_muscles   text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS secondary_muscles text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS movement_pattern  text,
  ADD COLUMN IF NOT EXISTS mechanic          text,
  ADD COLUMN IF NOT EXISTS force_type        text,
  ADD COLUMN IF NOT EXISTS difficulty        text,
  ADD COLUMN IF NOT EXISTS unilateral        boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS plane_of_motion   text,
  ADD COLUMN IF NOT EXISTS execution_steps   text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS common_mistakes   text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS breathing_pattern text,
  ADD COLUMN IF NOT EXISTS tempo_default     text,
  ADD COLUMN IF NOT EXISTS rpe_range         text,
  ADD COLUMN IF NOT EXISTS contraindications text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS regression_of     uuid REFERENCES public.exercise_library(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS progression_to    uuid REFERENCES public.exercise_library(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS preview_url       text,
  ADD COLUMN IF NOT EXISTS model_url         text,
  ADD COLUMN IF NOT EXISTS thumbnail_url     text,
  ADD COLUMN IF NOT EXISTS demo_video_url    text,
  ADD COLUMN IF NOT EXISTS search_aliases    text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS tags              text[] DEFAULT '{}';

-- CHECK constraints aditivos: só adicionam se ainda não existem
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'exercise_library_movement_pattern_chk'
  ) THEN
    ALTER TABLE public.exercise_library
      ADD CONSTRAINT exercise_library_movement_pattern_chk
      CHECK (movement_pattern IS NULL OR movement_pattern IN
        ('push','pull','squat','hinge','lunge','carry','rotation','core'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'exercise_library_mechanic_chk'
  ) THEN
    ALTER TABLE public.exercise_library
      ADD CONSTRAINT exercise_library_mechanic_chk
      CHECK (mechanic IS NULL OR mechanic IN ('composto','isolado'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'exercise_library_force_type_chk'
  ) THEN
    ALTER TABLE public.exercise_library
      ADD CONSTRAINT exercise_library_force_type_chk
      CHECK (force_type IS NULL OR force_type IN ('push','pull','static'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'exercise_library_difficulty_chk'
  ) THEN
    ALTER TABLE public.exercise_library
      ADD CONSTRAINT exercise_library_difficulty_chk
      CHECK (difficulty IS NULL OR difficulty IN ('iniciante','intermediario','avancado'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'exercise_library_plane_chk'
  ) THEN
    ALTER TABLE public.exercise_library
      ADD CONSTRAINT exercise_library_plane_chk
      CHECK (plane_of_motion IS NULL OR plane_of_motion IN ('sagital','frontal','transversal'));
  END IF;
END $$;

-- Índices
CREATE UNIQUE INDEX IF NOT EXISTS exercise_library_slug_uniq
  ON public.exercise_library (slug) WHERE slug IS NOT NULL;

CREATE INDEX IF NOT EXISTS exercise_library_movement_pattern_idx
  ON public.exercise_library (movement_pattern) WHERE movement_pattern IS NOT NULL;

CREATE INDEX IF NOT EXISTS exercise_library_difficulty_idx
  ON public.exercise_library (difficulty) WHERE difficulty IS NOT NULL;

CREATE INDEX IF NOT EXISTS exercise_library_primary_muscles_gin
  ON public.exercise_library USING gin (primary_muscles);

CREATE INDEX IF NOT EXISTS exercise_library_search_aliases_gin
  ON public.exercise_library USING gin (search_aliases);

CREATE INDEX IF NOT EXISTS exercise_library_tags_gin
  ON public.exercise_library USING gin (tags);

COMMENT ON COLUMN public.exercise_library.slug IS
  'URL-safe identifier, unique. Gerado a partir de name via unaccent + regex.';
COMMENT ON COLUMN public.exercise_library.movement_pattern IS
  'Padrão funcional: push|pull|squat|hinge|lunge|carry|rotation|core';
COMMENT ON COLUMN public.exercise_library.regression_of IS
  'FK pra versão mais difícil deste exercício (este é regressão dela).';
COMMENT ON COLUMN public.exercise_library.progression_to IS
  'FK pra versão mais difícil sugerida como próximo passo.';
