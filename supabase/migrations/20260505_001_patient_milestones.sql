-- supabase/migrations/20260505_001_patient_milestones.sql
-- Cria tabela de marcos clínicos (avaliações, revisões) ligados a pacientes.
-- Doctor cria marco direto na ficha; aparece no widget "Próximos Checkpoints".

CREATE TABLE IF NOT EXISTS public.patient_milestones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  doctor_id uuid REFERENCES public.doctors(id) ON DELETE SET NULL,
  due_date date NOT NULL,
  title text NOT NULL,
  kind text NOT NULL DEFAULT 'outro'
    CHECK (kind IN ('avaliacao','revisao','reavaliacao','exame','outro')),
  notes text,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS patient_milestones_patient_due_idx
  ON public.patient_milestones (patient_id, due_date);

ALTER TABLE public.patient_milestones ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "doctors_crud_own_patient_milestones" ON public.patient_milestones;
CREATE POLICY "doctors_crud_own_patient_milestones"
  ON public.patient_milestones FOR ALL
  USING (
    doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id = auth.uid()
    )
  )
  WITH CHECK (
    doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "patients_read_own_milestones" ON public.patient_milestones;
CREATE POLICY "patients_read_own_milestones"
  ON public.patient_milestones FOR SELECT
  USING (
    patient_id IN (
      SELECT id FROM public.patients WHERE profile_id = auth.uid()
    )
  );

-- Trigger pra atualizar updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at_patient_milestones()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_patient_milestones_updated ON public.patient_milestones;
CREATE TRIGGER trg_patient_milestones_updated
  BEFORE UPDATE ON public.patient_milestones
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at_patient_milestones();
