-- ============================================================================
-- Specialist Messages — Plano 1B (P3 do spec Master×Especialista)
-- ============================================================================
-- Spec: docs/superpowers/specs/2026-05-08-master-specialist-layer-design.md
--
-- Mensagens proativas do especialista pro paciente Master, geradas pela
-- IA Apex em voz do nutri e endossadas pelo nutri antes de envio.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.specialist_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id UUID NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  trigger_type TEXT NOT NULL CHECK (trigger_type IN ('streak_milestone','hydration_drop','checkin_gap','plan_revision_followup','post_first_consultation','manual')),
  trigger_payload JSONB,
  draft_content TEXT NOT NULL CHECK (char_length(draft_content) >= 1 AND char_length(draft_content) <= 1500),
  final_content TEXT CHECK (final_content IS NULL OR (char_length(final_content) >= 1 AND char_length(final_content) <= 1500)),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','approved','sent','seen','dismissed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  seen_at TIMESTAMPTZ,
  dismissed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_specialist_messages_doctor_status
  ON public.specialist_messages(doctor_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_specialist_messages_patient_status
  ON public.specialist_messages(patient_id, status, sent_at DESC);

COMMENT ON TABLE public.specialist_messages IS
  'Mensagens proativas do especialista pro paciente Master. Status flow: draft -> approved -> sent -> seen (ou dismissed em qualquer ponto).';

ALTER TABLE public.specialist_messages ENABLE ROW LEVEL SECURITY;

-- Patient lê suas próprias com status sent/seen
CREATE POLICY specialist_messages_select_patient ON public.specialist_messages
  FOR SELECT USING (
    status IN ('sent', 'seen') AND
    patient_id IN (
      SELECT pa.id FROM public.patients pa
      JOIN public.profiles pr ON pr.id = pa.profile_id
      WHERE pr.user_id = auth.uid()
    )
  );

-- Patient pode marcar como seen (UPDATE com seen_at)
CREATE POLICY specialist_messages_update_patient_seen ON public.specialist_messages
  FOR UPDATE USING (
    patient_id IN (
      SELECT pa.id FROM public.patients pa
      JOIN public.profiles pr ON pr.id = pa.profile_id
      WHERE pr.user_id = auth.uid()
    )
  )
  WITH CHECK (status IN ('sent', 'seen'));

-- Doctor lê de seus pacientes
CREATE POLICY specialist_messages_select_doctor ON public.specialist_messages
  FOR SELECT USING (
    doctor_id IN (
      SELECT d.id FROM public.doctors d
      JOIN public.profiles p ON p.id = d.profile_id
      WHERE p.user_id = auth.uid()
    )
  );

-- Doctor pode update (approve/dismiss)
CREATE POLICY specialist_messages_update_doctor ON public.specialist_messages
  FOR UPDATE USING (
    doctor_id IN (
      SELECT d.id FROM public.doctors d
      JOIN public.profiles p ON p.id = d.profile_id
      WHERE p.user_id = auth.uid()
    )
  );

-- Admin lê tudo
CREATE POLICY specialist_messages_select_admin ON public.specialist_messages
  FOR SELECT USING (get_my_role() = 'admin');

-- Insert é só via service-role (cron + draft tool)

-- Voice examples pro doctor
ALTER TABLE public.doctors
  ADD COLUMN IF NOT EXISTS voice_examples TEXT[];

COMMENT ON COLUMN public.doctors.voice_examples IS
  '5-10 exemplos de mensagens reais do nutri pra alimentar o gerador de drafts em voz dele. Round 1 manual; round 2 (futuro) usa fine-tuning.';
