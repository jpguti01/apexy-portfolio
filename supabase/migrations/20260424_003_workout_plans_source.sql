-- ============================================================
-- MIGRATION — Adicionar coluna source em workout_plans
-- ============================================================
-- Rastreia origem de planos de treino: specialist, ai, ou template_cached.
-- Complementa nutrition_plans que já possui source.

ALTER TABLE public.workout_plans
  ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'specialist'
  CHECK (source IN ('specialist','ai','template_cached'));

ALTER TABLE public.nutrition_plans DROP CONSTRAINT IF EXISTS nutrition_plans_source_check;
ALTER TABLE public.nutrition_plans ADD CONSTRAINT nutrition_plans_source_check
  CHECK (source IN ('specialist','ai','template_cached'));
