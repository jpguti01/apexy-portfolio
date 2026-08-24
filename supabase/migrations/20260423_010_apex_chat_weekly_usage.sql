-- Aditivo: contador semanal coexiste com diário até refactor completo.
-- Métrica oficial passa a ser semanal (rolling Mon-Sun, TZ America/Sao_Paulo)
-- mas mantemos a coluna `date` e o agregado diário para back-compat.

ALTER TABLE public.nutri_chat_usage
  ADD COLUMN IF NOT EXISTS week_start date;

-- Backfill: semana ISO (segunda-feira) baseada na coluna date existente.
UPDATE public.nutri_chat_usage
   SET week_start = date_trunc('week', date)::date
 WHERE week_start IS NULL;

CREATE INDEX IF NOT EXISTS idx_nutri_chat_usage_patient_week
  ON public.nutri_chat_usage(patient_id, week_start);

-- RPC para incremento atômico (evita race entre múltiplas requisições simultâneas).
CREATE OR REPLACE FUNCTION public.increment_nutri_usage_count(p_patient_id uuid, p_date date)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.nutri_chat_usage
     SET message_count = message_count + 1
   WHERE patient_id = p_patient_id AND date = p_date;
$$;

GRANT EXECUTE ON FUNCTION public.increment_nutri_usage_count(uuid, date) TO authenticated, service_role;
