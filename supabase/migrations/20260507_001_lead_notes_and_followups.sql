-- ============================================================
-- Lead notes & followups (Sub-projeto C2 — CRM tools)
-- ============================================================

-- 1. lead_notes — append-only history de qualificação
CREATE TABLE IF NOT EXISTS public.lead_notes (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id  UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  doctor_id   UUID REFERENCES public.doctors(id) ON DELETE SET NULL,
  note        TEXT NOT NULL CHECK (char_length(note) >= 10),
  source      TEXT NOT NULL DEFAULT 'apex'
              CHECK (source IN ('manual','apex')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_lead_notes_patient_created
  ON public.lead_notes(patient_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_lead_notes_doctor
  ON public.lead_notes(doctor_id) WHERE doctor_id IS NOT NULL;

ALTER TABLE public.lead_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "lead_notes_doctor_select"
  ON public.lead_notes FOR SELECT TO authenticated
  USING (doctor_id IN (
    SELECT d.id FROM public.doctors d
    JOIN public.profiles p ON p.id = d.profile_id
    WHERE p.user_id = auth.uid()
  ));

CREATE POLICY "lead_notes_admin_select"
  ON public.lead_notes FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  ));

CREATE POLICY "lead_notes_doctor_insert"
  ON public.lead_notes FOR INSERT TO authenticated
  WITH CHECK (doctor_id IN (
    SELECT d.id FROM public.doctors d
    JOIN public.profiles p ON p.id = d.profile_id
    WHERE p.user_id = auth.uid()
  ));

CREATE POLICY "lead_notes_admin_insert"
  ON public.lead_notes FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  ));

-- 2. lead_followups — lembretes futuros
CREATE TABLE IF NOT EXISTS public.lead_followups (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id    UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  doctor_id     UUID REFERENCES public.doctors(id) ON DELETE SET NULL,
  due_at        TIMESTAMPTZ NOT NULL,
  note          TEXT,
  status        TEXT NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending','done','cancelled')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at  TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_lead_followups_patient
  ON public.lead_followups(patient_id, due_at);
CREATE INDEX IF NOT EXISTS idx_lead_followups_doctor_pending
  ON public.lead_followups(doctor_id, due_at) WHERE status = 'pending';

ALTER TABLE public.lead_followups ENABLE ROW LEVEL SECURITY;

CREATE POLICY "lead_followups_doctor_select"
  ON public.lead_followups FOR SELECT TO authenticated
  USING (doctor_id IN (
    SELECT d.id FROM public.doctors d
    JOIN public.profiles p ON p.id = d.profile_id
    WHERE p.user_id = auth.uid()
  ));

CREATE POLICY "lead_followups_admin_select"
  ON public.lead_followups FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  ));

CREATE POLICY "lead_followups_doctor_insert"
  ON public.lead_followups FOR INSERT TO authenticated
  WITH CHECK (doctor_id IN (
    SELECT d.id FROM public.doctors d
    JOIN public.profiles p ON p.id = d.profile_id
    WHERE p.user_id = auth.uid()
  ));

CREATE POLICY "lead_followups_admin_insert"
  ON public.lead_followups FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  ));
