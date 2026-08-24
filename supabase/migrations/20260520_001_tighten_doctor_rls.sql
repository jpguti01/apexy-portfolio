-- Aperta RLS das tabelas clínicas: doctor só lê/escreve dados dos próprios pacientes.
-- Antes: várias policies usavam apenas `get_my_role() = 'doctor'` (qualquer nutri via qualquer dado).
-- Depois: doctor escopado por `patient_id IN (SELECT id FROM patients WHERE assigned_doctor_id = get_my_doctor_id())`.
-- Admin segue irrestrito. Paciente segue restrito ao próprio patient_id.

-- consultations
DROP POLICY IF EXISTS consultations_read ON public.consultations;
CREATE POLICY consultations_read ON public.consultations FOR SELECT USING (
  (get_my_role() = 'admin')
  OR (get_my_role() = 'doctor' AND patient_id IN (SELECT id FROM public.patients WHERE assigned_doctor_id = get_my_doctor_id()))
  OR (get_my_role() = 'patient' AND patient_id = get_my_patient_id())
);

DROP POLICY IF EXISTS consultations_write ON public.consultations;
CREATE POLICY consultations_write ON public.consultations FOR ALL
USING (
  (get_my_role() = 'admin')
  OR (get_my_role() = 'doctor' AND patient_id IN (SELECT id FROM public.patients WHERE assigned_doctor_id = get_my_doctor_id()))
)
WITH CHECK (
  (get_my_role() = 'admin')
  OR (get_my_role() = 'doctor' AND patient_id IN (SELECT id FROM public.patients WHERE assigned_doctor_id = get_my_doctor_id()))
);

-- energy_calculations
DROP POLICY IF EXISTS energy_calc_read ON public.energy_calculations;
CREATE POLICY energy_calc_read ON public.energy_calculations FOR SELECT USING (
  (get_my_role() = 'admin')
  OR (get_my_role() = 'doctor' AND patient_id IN (SELECT id FROM public.patients WHERE assigned_doctor_id = get_my_doctor_id()))
  OR (get_my_role() = 'patient' AND patient_id = get_my_patient_id())
);

DROP POLICY IF EXISTS energy_calc_write ON public.energy_calculations;
CREATE POLICY energy_calc_write ON public.energy_calculations FOR ALL
USING (
  (get_my_role() = 'admin')
  OR (get_my_role() = 'doctor' AND patient_id IN (SELECT id FROM public.patients WHERE assigned_doctor_id = get_my_doctor_id()))
)
WITH CHECK (
  (get_my_role() = 'admin')
  OR (get_my_role() = 'doctor' AND patient_id IN (SELECT id FROM public.patients WHERE assigned_doctor_id = get_my_doctor_id()))
);

-- guidelines
DROP POLICY IF EXISTS guidelines_read ON public.guidelines;
CREATE POLICY guidelines_read ON public.guidelines FOR SELECT USING (
  (get_my_role() = 'admin')
  OR (get_my_role() = 'doctor' AND patient_id IN (SELECT id FROM public.patients WHERE assigned_doctor_id = get_my_doctor_id()))
  OR (get_my_role() = 'patient' AND patient_id = get_my_patient_id())
);

DROP POLICY IF EXISTS guidelines_write ON public.guidelines;
CREATE POLICY guidelines_write ON public.guidelines FOR ALL
USING (
  (get_my_role() = 'admin')
  OR (get_my_role() = 'doctor' AND patient_id IN (SELECT id FROM public.patients WHERE assigned_doctor_id = get_my_doctor_id()))
)
WITH CHECK (
  (get_my_role() = 'admin')
  OR (get_my_role() = 'doctor' AND patient_id IN (SELECT id FROM public.patients WHERE assigned_doctor_id = get_my_doctor_id()))
);

-- lab_exams
DROP POLICY IF EXISTS lab_exams_read ON public.lab_exams;
CREATE POLICY lab_exams_read ON public.lab_exams FOR SELECT USING (
  (get_my_role() = 'admin')
  OR (get_my_role() = 'doctor' AND patient_id IN (SELECT id FROM public.patients WHERE assigned_doctor_id = get_my_doctor_id()))
  OR (get_my_role() = 'patient' AND patient_id = get_my_patient_id())
);

DROP POLICY IF EXISTS lab_exams_write ON public.lab_exams;
CREATE POLICY lab_exams_write ON public.lab_exams FOR ALL
USING (
  (get_my_role() = 'admin')
  OR (get_my_role() = 'doctor' AND patient_id IN (SELECT id FROM public.patients WHERE assigned_doctor_id = get_my_doctor_id()))
)
WITH CHECK (
  (get_my_role() = 'admin')
  OR (get_my_role() = 'doctor' AND patient_id IN (SELECT id FROM public.patients WHERE assigned_doctor_id = get_my_doctor_id()))
);

-- supplements
DROP POLICY IF EXISTS supplements_read ON public.supplements;
CREATE POLICY supplements_read ON public.supplements FOR SELECT USING (
  (get_my_role() = 'admin')
  OR (get_my_role() = 'doctor' AND patient_id IN (SELECT id FROM public.patients WHERE assigned_doctor_id = get_my_doctor_id()))
  OR (get_my_role() = 'patient' AND patient_id = get_my_patient_id())
);

DROP POLICY IF EXISTS supplements_write ON public.supplements;
CREATE POLICY supplements_write ON public.supplements FOR ALL
USING (
  (get_my_role() = 'admin')
  OR (get_my_role() = 'doctor' AND patient_id IN (SELECT id FROM public.patients WHERE assigned_doctor_id = get_my_doctor_id()))
)
WITH CHECK (
  (get_my_role() = 'admin')
  OR (get_my_role() = 'doctor' AND patient_id IN (SELECT id FROM public.patients WHERE assigned_doctor_id = get_my_doctor_id()))
);

-- anamneses (write — read já estava ok)
DROP POLICY IF EXISTS anamneses_write ON public.anamneses;
CREATE POLICY anamneses_write ON public.anamneses FOR ALL
USING (
  (get_my_role() = 'admin')
  OR (get_my_role() = 'doctor' AND patient_id IN (SELECT id FROM public.patients WHERE assigned_doctor_id = get_my_doctor_id()))
)
WITH CHECK (
  (get_my_role() = 'admin')
  OR (get_my_role() = 'doctor' AND patient_id IN (SELECT id FROM public.patients WHERE assigned_doctor_id = get_my_doctor_id()))
);

-- nutrition_plans (update — select já estava ok)
DROP POLICY IF EXISTS nutrition_plans_update ON public.nutrition_plans;
CREATE POLICY nutrition_plans_update ON public.nutrition_plans FOR UPDATE
USING (
  (get_my_role() = 'admin')
  OR (get_my_role() = 'doctor' AND patient_id IN (SELECT id FROM public.patients WHERE assigned_doctor_id = get_my_doctor_id()))
)
WITH CHECK (
  (get_my_role() = 'admin')
  OR (get_my_role() = 'doctor' AND patient_id IN (SELECT id FROM public.patients WHERE assigned_doctor_id = get_my_doctor_id()))
);

-- progress_photos (doctor select duplicado broad — remove o redundante)
DROP POLICY IF EXISTS progress_photos_doctor_select ON public.progress_photos;
-- A policy progress_photos_read (já existente) cobre o doctor escopado quando combinada com refino:
DROP POLICY IF EXISTS progress_photos_read ON public.progress_photos;
CREATE POLICY progress_photos_read ON public.progress_photos FOR SELECT USING (
  (get_my_role() = 'admin')
  OR (get_my_role() = 'doctor' AND patient_id IN (SELECT id FROM public.patients WHERE assigned_doctor_id = get_my_doctor_id()))
  OR (get_my_role() = 'patient' AND patient_id = get_my_patient_id())
);

DROP POLICY IF EXISTS progress_photos_write ON public.progress_photos;
CREATE POLICY progress_photos_write ON public.progress_photos FOR ALL
USING (
  (get_my_role() = 'admin')
  OR (get_my_role() = 'doctor' AND patient_id IN (SELECT id FROM public.patients WHERE assigned_doctor_id = get_my_doctor_id()))
  OR (get_my_role() = 'patient' AND patient_id = get_my_patient_id())
)
WITH CHECK (
  (get_my_role() = 'admin')
  OR (get_my_role() = 'doctor' AND patient_id IN (SELECT id FROM public.patients WHERE assigned_doctor_id = get_my_doctor_id()))
  OR (get_my_role() = 'patient' AND patient_id = get_my_patient_id())
);

-- workout_plans (manage_doctor + doctor_admin_write_plans — ambas broad)
DROP POLICY IF EXISTS workout_plans_manage_doctor ON public.workout_plans;
DROP POLICY IF EXISTS doctor_admin_write_plans ON public.workout_plans;
CREATE POLICY workout_plans_manage_doctor ON public.workout_plans FOR ALL
USING (
  (get_my_role() = 'admin')
  OR (get_my_role() = 'doctor' AND patient_id IN (SELECT id FROM public.patients WHERE assigned_doctor_id = get_my_doctor_id()))
)
WITH CHECK (
  (get_my_role() = 'admin')
  OR (get_my_role() = 'doctor' AND patient_id IN (SELECT id FROM public.patients WHERE assigned_doctor_id = get_my_doctor_id()))
);
