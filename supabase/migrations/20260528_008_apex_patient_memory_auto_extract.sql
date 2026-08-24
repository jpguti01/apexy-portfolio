-- ============================================================
-- Apex IA Onda 3 — auto-extractor de memórias
-- Adiciona colunas de tracking pra distinguir entries auto-extracted
-- (via Haiku no fim de conversa) das manualmente criadas pelo doctor.
-- ============================================================

ALTER TABLE public.apex_patient_memory
  ADD COLUMN IF NOT EXISTS auto_extracted        boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS extraction_confidence numeric(3,2) CHECK (extraction_confidence BETWEEN 0 AND 1),
  ADD COLUMN IF NOT EXISTS extraction_model      text,
  ADD COLUMN IF NOT EXISTS review_status         text NOT NULL DEFAULT 'approved'
                                                  CHECK (review_status IN ('approved','pending','rejected'));

CREATE INDEX IF NOT EXISTS apex_patient_memory_pending_idx
  ON public.apex_patient_memory (doctor_id, created_at DESC)
  WHERE review_status = 'pending' AND archived_at IS NULL;

CREATE INDEX IF NOT EXISTS apex_patient_memory_auto_extracted_idx
  ON public.apex_patient_memory (patient_id, created_at DESC)
  WHERE auto_extracted = true;

COMMENT ON COLUMN public.apex_patient_memory.review_status IS
  'approved (default — visivel pro Apex), pending (auto-extracted baixa confiança), rejected (doctor rejeitou)';
COMMENT ON COLUMN public.apex_patient_memory.auto_extracted IS
  'true quando Apex Haiku extraiu automaticamente da conversa';
