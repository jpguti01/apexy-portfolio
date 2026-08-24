-- ============================================================================
-- Weekly Recap Email — Sub-projeto #4.5
-- ============================================================================
-- Spec: docs/superpowers/specs/2026-05-08-engagement-polish-design.md (item 4.5)
--
-- Opt-out flag pra paciente desabilitar email de domingo.
-- Default true (opt-in by default; user opta sair em preferências).
-- ============================================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS weekly_recap_enabled BOOLEAN NOT NULL DEFAULT TRUE;

COMMENT ON COLUMN public.profiles.weekly_recap_enabled IS
  'Opt-out flag pra weekly recap email. Default true; toggle em /preferencias/notificacoes.';

CREATE INDEX IF NOT EXISTS idx_profiles_weekly_recap_enabled
  ON public.profiles(weekly_recap_enabled)
  WHERE weekly_recap_enabled = TRUE;
