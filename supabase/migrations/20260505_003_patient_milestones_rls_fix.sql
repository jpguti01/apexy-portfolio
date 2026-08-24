-- supabase/migrations/20260505_003_patient_milestones_rls_fix.sql
-- Fix RLS policies em patient_milestones:
--   1. Join key correto (profiles.user_id = auth.uid(), nao profile_id)
--   2. Doctor write valida que patient_id e paciente do doctor (via specialist_assignments)
--   3. Adiciona policy de admin pra consistencia com outras tabelas patient-scoped

DROP POLICY IF EXISTS "doctors_crud_own_patient_milestones" ON public.patient_milestones;
DROP POLICY IF EXISTS "patients_read_own_milestones" ON public.patient_milestones;

-- Doctor pode CRUD em milestones de pacientes ATIVAMENTE atribuidos a ele
CREATE POLICY "doctor manages assigned patient milestones"
  ON public.patient_milestones FOR ALL
  USING (
    doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id IN (
        SELECT id FROM public.profiles WHERE user_id = auth.uid()
      )
    )
  )
  WITH CHECK (
    doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id IN (
        SELECT id FROM public.profiles WHERE user_id = auth.uid()
      )
    )
    AND patient_id IN (
      SELECT patient_id FROM public.specialist_assignments
      WHERE ended_at IS NULL
        AND doctor_id IN (
          SELECT id FROM public.doctors WHERE profile_id IN (
            SELECT id FROM public.profiles WHERE user_id = auth.uid()
          )
        )
    )
  );

-- Paciente le seus proprios milestones
CREATE POLICY "patient reads own milestones"
  ON public.patient_milestones FOR SELECT
  USING (
    patient_id IN (
      SELECT id FROM public.patients WHERE profile_id IN (
        SELECT id FROM public.profiles WHERE user_id = auth.uid()
      )
    )
  );

-- Admin pra triagem/cleanup
CREATE POLICY "admin manages patient milestones"
  ON public.patient_milestones FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin'
    )
  );
