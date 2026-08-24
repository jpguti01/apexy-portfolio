-- ============================================================================
-- Living Cockpit — Foundation (Plano 2A)
-- ============================================================================
-- Spec: docs/superpowers/specs/2026-04-30-living-cockpit-hoje-design.md
--
-- Adiciona:
-- 1. dashboard_layout em patients (consumido pela customização v1 — Plano 2C)
-- 2. cockpit_intro_seen em profiles (controla animação de materialização first-time)
-- ============================================================================

ALTER TABLE public.patients
  ADD COLUMN IF NOT EXISTS dashboard_layout JSONB DEFAULT NULL;

COMMENT ON COLUMN public.patients.dashboard_layout IS
  'Layout customizado do cockpit /hoje. Schema: {"panels": [{"id","hidden","slot_index"}]}. NULL = layout default.';

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS cockpit_intro_seen BOOLEAN NOT NULL DEFAULT FALSE;

COMMENT ON COLUMN public.profiles.cockpit_intro_seen IS
  'Marca true após o paciente ver a animação de materialização do cockpit (2s) na primeira vez. Persiste por usuário.';
