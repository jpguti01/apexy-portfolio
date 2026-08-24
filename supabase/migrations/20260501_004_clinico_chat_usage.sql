-- Rate limit Free do Apex Clínico (assistente IA do nutri).
-- Espelha o padrão de `nutri_chat_usage` (paciente), simplificado pra contagem diária.
-- Free: 50 msg/dia. Pro/Master: ilimitado (não consulta esta tabela).

CREATE TABLE IF NOT EXISTS public.clinico_chat_usage (
  doctor_id uuid NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  date date NOT NULL,
  message_count int NOT NULL DEFAULT 0,
  PRIMARY KEY (doctor_id, date)
);

ALTER TABLE public.clinico_chat_usage ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "doctor reads own usage" ON public.clinico_chat_usage;
CREATE POLICY "doctor reads own usage" ON public.clinico_chat_usage
  FOR SELECT USING (doctor_id IN (
    SELECT id FROM public.doctors WHERE profile_id IN (
      SELECT id FROM public.profiles WHERE user_id = auth.uid()
    )
  ));

DROP POLICY IF EXISTS "admin reads all clinico usage" ON public.clinico_chat_usage;
CREATE POLICY "admin reads all clinico usage" ON public.clinico_chat_usage
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  ));
