-- Specialist assignment + capacity (Pro auto-match + Master wizard).
-- Suporta: doctors definem capacity, paciente Pro/Master tem assignment ativo
-- com valores de split, waitlist quando todos cheios.

-- 1. Capacity por especialista
ALTER TABLE public.doctors
  ADD COLUMN IF NOT EXISTS accepting_pro_patients boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS max_pro_patients int NOT NULL DEFAULT 30,
  ADD COLUMN IF NOT EXISTS accepting_master_patients boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS max_master_patients int NOT NULL DEFAULT 10;

-- 2. Assignments ativos (Master + Pro)
CREATE TABLE IF NOT EXISTS public.specialist_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  doctor_id uuid NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  tier text NOT NULL CHECK (tier IN ('pro','master')),
  started_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz,
  end_reason text CHECK (end_reason IN ('patient_left','specialist_dismissed','tier_downgrade','cancellation','admin')),
  monthly_specialist_amount_cents int NOT NULL,
  monthly_apex_amount_cents int NOT NULL,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS specialist_assignments_active_doctor_idx
  ON public.specialist_assignments (doctor_id, tier)
  WHERE ended_at IS NULL;

CREATE INDEX IF NOT EXISTS specialist_assignments_active_patient_idx
  ON public.specialist_assignments (patient_id)
  WHERE ended_at IS NULL;

ALTER TABLE public.specialist_assignments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "patient reads own assignments" ON public.specialist_assignments;
CREATE POLICY "patient reads own assignments" ON public.specialist_assignments
  FOR SELECT USING (patient_id IN (
    SELECT id FROM public.patients WHERE profile_id IN (
      SELECT id FROM public.profiles WHERE user_id = auth.uid()
    )
  ));

DROP POLICY IF EXISTS "doctor reads own assignments" ON public.specialist_assignments;
CREATE POLICY "doctor reads own assignments" ON public.specialist_assignments
  FOR SELECT USING (doctor_id IN (
    SELECT id FROM public.doctors WHERE profile_id IN (
      SELECT id FROM public.profiles WHERE user_id = auth.uid()
    )
  ));

DROP POLICY IF EXISTS "admin manages assignments" ON public.specialist_assignments;
CREATE POLICY "admin manages assignments" ON public.specialist_assignments
  FOR ALL USING (EXISTS (
    SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin'
  ));

-- 3. Waitlist (quando matching falha — todos cheios ou sem specialty compatível)
CREATE TABLE IF NOT EXISTS public.assignment_waitlist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  tier text NOT NULL CHECK (tier IN ('pro','master')),
  payment_id uuid REFERENCES public.payments(id),
  reason text NOT NULL CHECK (reason IN ('no_specialists_available','specialty_mismatch','at_capacity')),
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  resolved_doctor_id uuid REFERENCES public.doctors(id),
  notes text
);

CREATE INDEX IF NOT EXISTS assignment_waitlist_unresolved_idx
  ON public.assignment_waitlist (created_at DESC)
  WHERE resolved_at IS NULL;

ALTER TABLE public.assignment_waitlist ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "patient reads own waitlist" ON public.assignment_waitlist;
CREATE POLICY "patient reads own waitlist" ON public.assignment_waitlist
  FOR SELECT USING (patient_id IN (
    SELECT id FROM public.patients WHERE profile_id IN (
      SELECT id FROM public.profiles WHERE user_id = auth.uid()
    )
  ));

DROP POLICY IF EXISTS "admin manages waitlist" ON public.assignment_waitlist;
CREATE POLICY "admin manages waitlist" ON public.assignment_waitlist
  FOR ALL USING (EXISTS (
    SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin'
  ));

-- 4. Flag em patients pra Master selection pendente (set pelo webhook após pagamento Master)
ALTER TABLE public.patients
  ADD COLUMN IF NOT EXISTS needs_master_selection boolean NOT NULL DEFAULT false;
