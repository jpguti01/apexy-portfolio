-- Bug crítico descoberto após smoke do Patient Memory:
-- A policy de INSERT em patient_memory exigia get_my_role() IN ('admin','doctor'),
-- mas o agente Apex (api/nutri) usa client autenticado do PACIENTE pra
-- salvar facts via tool save_fact. Resultado: RLS bloqueia, fact nunca persiste.
--
-- Fix: permitir paciente inserir/atualizar facts do próprio patient_id.
-- Source 'user_chat' já delimita ao caso normal; admin/doctor mantêm acesso
-- total via segunda alternativa do USING/WITH CHECK.

DROP POLICY IF EXISTS "patient_memory_doctor_insert" ON public.patient_memory;
DROP POLICY IF EXISTS "patient_memory_doctor_update" ON public.patient_memory;

CREATE POLICY "patient_memory_self_or_doctor_insert"
  ON public.patient_memory
  FOR INSERT
  WITH CHECK (
    patient_id IN (
      SELECT p.id FROM public.patients p
      JOIN public.profiles pro ON pro.id = p.profile_id
      WHERE pro.user_id = auth.uid()
    )
    OR public.get_my_role() IN ('admin', 'doctor')
  );

CREATE POLICY "patient_memory_self_or_doctor_update"
  ON public.patient_memory
  FOR UPDATE
  USING (
    patient_id IN (
      SELECT p.id FROM public.patients p
      JOIN public.profiles pro ON pro.id = p.profile_id
      WHERE pro.user_id = auth.uid()
    )
    OR public.get_my_role() IN ('admin', 'doctor')
  );

COMMENT ON POLICY "patient_memory_self_or_doctor_insert" ON public.patient_memory IS
  'Paciente pode inserir facts do próprio patient_id (caso normal: agente Apex via tool save_fact). Doctor/admin mantêm acesso total.';
