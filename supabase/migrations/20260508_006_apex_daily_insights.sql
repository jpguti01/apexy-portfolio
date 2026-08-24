-- ============================================================================
-- Apex Daily Insights — Plano 5A (categoria A do power features)
-- ============================================================================
-- Spec: docs/superpowers/specs/2026-05-08-hoje-power-features-design.md
--
-- Tabela cacheia conteúdo gerado pela IA por paciente, kind e dia.
-- Quando há mudança material (novo check-in, refeição, hidratação salva),
-- registro é invalidado (invalidated_at preenchido) e a próxima leitura
-- regenera.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.apex_daily_insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('greeting','weight','adherence','streak')),
  content TEXT NOT NULL CHECK (char_length(content) <= 500),
  generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  valid_for_date DATE NOT NULL,
  invalidated_at TIMESTAMPTZ,
  UNIQUE (patient_id, kind, valid_for_date)
);

CREATE INDEX IF NOT EXISTS idx_apex_daily_insights_lookup
  ON public.apex_daily_insights(patient_id, valid_for_date, kind);

COMMENT ON TABLE public.apex_daily_insights IS
  'Cache de insights e greeting gerados pela IA Apex pro cockpit /hoje. Híbrido — invalida em mudanças materiais.';

-- RLS
ALTER TABLE public.apex_daily_insights ENABLE ROW LEVEL SECURITY;

-- Paciente lê os próprios insights
CREATE POLICY apex_daily_insights_select_self ON public.apex_daily_insights
  FOR SELECT USING (
    patient_id IN (
      SELECT pa.id FROM public.patients pa
      JOIN public.profiles pr ON pr.id = pa.profile_id
      WHERE pr.user_id = auth.uid()
    )
  );

-- Doctor lê de seus pacientes (debugging)
CREATE POLICY apex_daily_insights_select_doctor ON public.apex_daily_insights
  FOR SELECT USING (
    patient_id IN (
      SELECT pa.id FROM public.patients pa
      WHERE pa.assigned_doctor_id IN (
        SELECT d.id FROM public.doctors d
        JOIN public.profiles p ON p.id = d.profile_id
        WHERE p.user_id = auth.uid()
      )
    )
  );

-- Admin lê tudo
CREATE POLICY apex_daily_insights_select_admin ON public.apex_daily_insights
  FOR SELECT USING (get_my_role() = 'admin');

-- Insert/update só via service-role (server-side)
-- Sem policies = bloqueado por RLS pra clients, OK
