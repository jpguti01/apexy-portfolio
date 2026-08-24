-- ============================================================
-- Exercise Library AI Generator — tracking columns
-- Permite Claude gerar metadata estruturada pra exercises e
-- humano revisar antes de persistir como autoritative.
-- ============================================================

ALTER TABLE public.exercise_library
  ADD COLUMN IF NOT EXISTS ai_generated_at   timestamptz,
  ADD COLUMN IF NOT EXISTS ai_model          text,
  ADD COLUMN IF NOT EXISTS ai_confidence     numeric(3,2),
  ADD COLUMN IF NOT EXISTS ai_review_status  text DEFAULT 'human_authored'
                                              CHECK (ai_review_status IN ('human_authored','ai_pending','ai_approved','ai_rejected','ai_edited')),
  ADD COLUMN IF NOT EXISTS ai_raw_response   jsonb;

CREATE INDEX IF NOT EXISTS exercise_library_ai_pending_idx
  ON public.exercise_library (ai_review_status, ai_generated_at DESC)
  WHERE ai_review_status = 'ai_pending';

COMMENT ON COLUMN public.exercise_library.ai_review_status IS
  'Tracking de AI-generated rows: human_authored (default), ai_pending (gerado, aguarda review), ai_approved (humano aprovou), ai_rejected (humano rejeitou — pode ser deletado), ai_edited (humano aprovou após editar)';
