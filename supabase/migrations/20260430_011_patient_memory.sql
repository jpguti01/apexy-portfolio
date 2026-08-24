-- T15a — Patient Memory: long-term facts sobre o paciente que o agente Apex
-- pode acumular ao longo das conversas. Reduz redundância (paciente não precisa
-- repetir alergias toda vez), aumenta personalização e diminui custo de tokens
-- (fatos chave injetados no system prompt em vez de toda a conversa).
--
-- Schema simples: KV com namespacing por chave + metadata.
-- Categorias canônicas em lib/apex/memory.ts.

CREATE TABLE IF NOT EXISTS public.patient_memory (
  id BIGSERIAL PRIMARY KEY,
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  key TEXT NOT NULL,
  value TEXT NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('user_chat', 'doctor_input', 'check_in', 'apex_inferred')),
  confidence INT DEFAULT 70 CHECK (confidence BETWEEN 0 AND 100),
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (patient_id, key, value)
);

CREATE INDEX IF NOT EXISTS patient_memory_patient_idx
  ON public.patient_memory (patient_id, key);

CREATE INDEX IF NOT EXISTS patient_memory_expires_idx
  ON public.patient_memory (expires_at)
  WHERE expires_at IS NOT NULL;

-- Trigger pra atualizar updated_at em UPDATE
CREATE OR REPLACE FUNCTION public.patient_memory_touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS patient_memory_touch ON public.patient_memory;
CREATE TRIGGER patient_memory_touch
  BEFORE UPDATE ON public.patient_memory
  FOR EACH ROW EXECUTE FUNCTION public.patient_memory_touch_updated_at();

-- RLS: paciente vê o próprio; doctor vinculado vê do seu paciente; admin vê tudo.
ALTER TABLE public.patient_memory ENABLE ROW LEVEL SECURITY;

CREATE POLICY "patient_memory_select_own_or_doctor"
  ON public.patient_memory
  FOR SELECT
  USING (
    patient_id IN (
      SELECT p.id FROM public.patients p
      JOIN public.profiles pro ON pro.id = p.profile_id
      WHERE pro.user_id = auth.uid()
    )
    OR public.get_my_role() IN ('admin', 'doctor')
  );

-- Apenas admin/doctor inserem manualmente. Paciente write é via service role
-- (api/nutri quando agente chama tool save_fact).
CREATE POLICY "patient_memory_doctor_insert"
  ON public.patient_memory
  FOR INSERT
  WITH CHECK (
    public.get_my_role() IN ('admin', 'doctor')
  );

CREATE POLICY "patient_memory_doctor_update"
  ON public.patient_memory
  FOR UPDATE
  USING (public.get_my_role() IN ('admin', 'doctor'));

-- Paciente pode deletar a própria memória (LGPD)
CREATE POLICY "patient_memory_patient_delete_own"
  ON public.patient_memory
  FOR DELETE
  USING (
    patient_id IN (
      SELECT p.id FROM public.patients p
      JOIN public.profiles pro ON pro.id = p.profile_id
      WHERE pro.user_id = auth.uid()
    )
    OR public.get_my_role() IN ('admin', 'doctor')
  );

COMMENT ON TABLE public.patient_memory IS
  'Patient Memory (T15a): long-term facts sobre paciente acumulados via chat IA, doctor input, check-ins. Injetado no system prompt do Apex pra reduzir redundância e custo de tokens.';
