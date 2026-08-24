-- Adiciona payments.external_id para suportar cobranças que NÃO são vinculadas
-- a appointments (ex: upgrade de assinatura sub_<tier>_<patient>_<ts>).
--
-- Estratégia:
-- - external_id (TEXT, NULLABLE) — vai estar populado em rows de subscription
--   e null em rows legadas (cobranças de consulta usam appointment_id).
-- - appointment_id continua FK não-nullable em consultas, mas vamos relaxar
--   pra NULLABLE pra permitir rows de subscription sem appointment.
-- - Index pra lookup O(1) pelo external_id no webhook.

ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS external_id TEXT;

-- Relaxa appointment_id pra null para suportar subscriptions
ALTER TABLE public.payments
  ALTER COLUMN appointment_id DROP NOT NULL;

CREATE INDEX IF NOT EXISTS payments_external_id_idx
  ON public.payments (external_id)
  WHERE external_id IS NOT NULL;

COMMENT ON COLUMN public.payments.external_id IS
  'ID externo enviado no AbacatePay externalId. Prefixo sub_ = upgrade de assinatura, sem appointment.';
