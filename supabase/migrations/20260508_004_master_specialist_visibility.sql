-- ============================================================================
-- Master×Especialista — Visibility Layer (Plano 1A)
-- ============================================================================
-- Spec: docs/superpowers/specs/2026-05-08-master-specialist-layer-design.md
--
-- Adiciona:
-- 1. Cota mensal de consulta no Master (campos em patients)
-- 2. Cadência de revisão de plano (campos em nutrition_plans + tabela nova)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Cota mensal de consulta (1/mês incluído no Master)
-- ----------------------------------------------------------------------------
ALTER TABLE public.patients
  ADD COLUMN IF NOT EXISTS master_consultations_used_count INT NOT NULL DEFAULT 0
    CHECK (master_consultations_used_count >= 0),
  ADD COLUMN IF NOT EXISTS master_consultations_quota_month TEXT
    CHECK (master_consultations_quota_month ~ '^\d{4}-\d{2}$' OR master_consultations_quota_month IS NULL);

COMMENT ON COLUMN public.patients.master_consultations_used_count IS
  'Quantidade de consultas Master usadas no mês corrente (master_consultations_quota_month).';
COMMENT ON COLUMN public.patients.master_consultations_quota_month IS
  'Mês corrente da cota no formato YYYY-MM. Quando muda, count reseta lazy on-write.';

-- ----------------------------------------------------------------------------
-- 2. Cadência de revisão de plano nutricional
-- ----------------------------------------------------------------------------
ALTER TABLE public.nutrition_plans
  ADD COLUMN IF NOT EXISTS last_reviewed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS review_count INT NOT NULL DEFAULT 0
    CHECK (review_count >= 0);

COMMENT ON COLUMN public.nutrition_plans.last_reviewed_at IS
  'Timestamp da última revisão registrada via /api/specialist/reviews. NULL se nunca revisado.';
COMMENT ON COLUMN public.nutrition_plans.review_count IS
  'Quantas revisões já foram registradas pra esse plano.';

-- Tabela de timeline de revisões
CREATE TABLE IF NOT EXISTS public.nutrition_plan_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id UUID NOT NULL REFERENCES public.nutrition_plans(id) ON DELETE CASCADE,
  doctor_id UUID NOT NULL REFERENCES public.doctors(id) ON DELETE RESTRICT,
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  summary TEXT NOT NULL CHECK (char_length(summary) >= 1 AND char_length(summary) <= 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_nutrition_plan_reviews_plan
  ON public.nutrition_plan_reviews(plan_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_nutrition_plan_reviews_patient
  ON public.nutrition_plan_reviews(patient_id, created_at DESC);

COMMENT ON TABLE public.nutrition_plan_reviews IS
  'Timeline de revisões de plano nutricional. Cada row = 1 revisão registrada pelo doctor.';

-- RLS
ALTER TABLE public.nutrition_plan_reviews ENABLE ROW LEVEL SECURITY;

-- Paciente lê suas próprias revisões
CREATE POLICY nutrition_plan_reviews_select_patient ON public.nutrition_plan_reviews
  FOR SELECT USING (
    patient_id IN (
      SELECT pa.id FROM public.patients pa
      JOIN public.profiles pr ON pr.id = pa.profile_id
      WHERE pr.user_id = auth.uid()
    )
  );

-- Doctor lê revisões de seus pacientes (assigned)
CREATE POLICY nutrition_plan_reviews_select_doctor ON public.nutrition_plan_reviews
  FOR SELECT USING (
    doctor_id IN (
      SELECT d.id FROM public.doctors d
      JOIN public.profiles p ON p.id = d.profile_id
      WHERE p.user_id = auth.uid()
    )
  );

-- Admin lê tudo
CREATE POLICY nutrition_plan_reviews_select_admin ON public.nutrition_plan_reviews
  FOR SELECT USING (get_my_role() = 'admin');

-- Insert é só via service-role (API /api/specialist/reviews)
-- Sem policy de INSERT pra clients = bloqueado por default sob RLS
