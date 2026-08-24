-- ============================================================
-- Patient Memory Transparency (LGPD)
-- Paciente vê próprias memórias approved + pode archive (esquecer).
-- ============================================================

DROP POLICY IF EXISTS "memory_patient_self_select" ON public.apex_patient_memory;
CREATE POLICY "memory_patient_self_select" ON public.apex_patient_memory
  FOR SELECT TO authenticated
  USING (
    patient_id IN (
      SELECT pa.id
      FROM public.patients pa
      JOIN public.profiles pr ON pr.id = pa.profile_id
      WHERE pr.user_id = (SELECT auth.uid())
    )
    AND review_status = 'approved'
    AND archived_at IS NULL
  );

DROP POLICY IF EXISTS "memory_patient_self_archive" ON public.apex_patient_memory;
CREATE POLICY "memory_patient_self_archive" ON public.apex_patient_memory
  FOR UPDATE TO authenticated
  USING (
    patient_id IN (
      SELECT pa.id
      FROM public.patients pa
      JOIN public.profiles pr ON pr.id = pa.profile_id
      WHERE pr.user_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    patient_id IN (
      SELECT pa.id
      FROM public.patients pa
      JOIN public.profiles pr ON pr.id = pa.profile_id
      WHERE pr.user_id = (SELECT auth.uid())
    )
  );

COMMENT ON POLICY "memory_patient_self_select" ON public.apex_patient_memory IS
  'LGPD transparency: paciente vê próprias memórias approved (não pending — doctor revisa).';
COMMENT ON POLICY "memory_patient_self_archive" ON public.apex_patient_memory IS
  'LGPD direito ao esquecimento: paciente pode setar archived_at em própria memória.';
