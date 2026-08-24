-- Exercise Library 3D — Fase 1 (Fixes from code review)
-- Aditiva e idempotente. Aplica fixes ao 20260514_002:
--   1. Comments adicionais documentando enums bilíngues e formatos
--   2. CHECK constraints contra self-reference em regression_of/progression_to
--   3. Índices partiais nos FKs pra suportar "exercícios que progridem de X"

-- ============================================================
-- 1. Comments documentando enums bilíngues e formatos
-- ============================================================

COMMENT ON COLUMN public.exercise_library.movement_pattern IS
  'Padrão funcional (English por convenção internacional Gray Cook et al.): push|pull|squat|hinge|lunge|carry|rotation|core';

COMMENT ON COLUMN public.exercise_library.force_type IS
  'Tipo de força (English por convenção biomecânica): push|pull|static. Independente de movement_pattern (overlap intencional).';

COMMENT ON COLUMN public.exercise_library.difficulty IS
  'Dificuldade: iniciante|intermediario|avancado (sem acento na coluna; UI renderiza acentos).';

COMMENT ON COLUMN public.exercise_library.tempo_default IS
  'Tempo de execução no formato "excentrico-pausa-concentrico-pausa" em segundos. Ex: "2-0-1-0".';

COMMENT ON COLUMN public.exercise_library.rpe_range IS
  'Faixa RPE sugerida como string. Ex: "7-9" (escala Borg-CR10).';

COMMENT ON COLUMN public.exercise_library.breathing_pattern IS
  'Padrão respiratório em texto livre PT-BR. Ex: "Inspira na descida, expira na subida".';

-- ============================================================
-- 2. Self-reference CHECK constraints
-- ============================================================

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'exercise_library_regression_not_self_chk'
  ) THEN
    ALTER TABLE public.exercise_library
      ADD CONSTRAINT exercise_library_regression_not_self_chk
      CHECK (regression_of IS NULL OR regression_of <> id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'exercise_library_progression_not_self_chk'
  ) THEN
    ALTER TABLE public.exercise_library
      ADD CONSTRAINT exercise_library_progression_not_self_chk
      CHECK (progression_to IS NULL OR progression_to <> id);
  END IF;
END $$;

-- ============================================================
-- 3. Partial indexes on FK columns
-- ============================================================

CREATE INDEX IF NOT EXISTS exercise_library_regression_of_idx
  ON public.exercise_library (regression_of) WHERE regression_of IS NOT NULL;

CREATE INDEX IF NOT EXISTS exercise_library_progression_to_idx
  ON public.exercise_library (progression_to) WHERE progression_to IS NOT NULL;
