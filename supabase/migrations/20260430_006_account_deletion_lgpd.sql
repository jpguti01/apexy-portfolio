-- LGPD art. 18, IV — direito à exclusão de dados.
-- Soft delete com janela de 30 dias para reversão; depois hard delete via cron.
-- profiles.deleted_at: timestamp da requisição. NULL = conta ativa.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS profiles_deleted_at_idx
  ON public.profiles (deleted_at)
  WHERE deleted_at IS NOT NULL;

COMMENT ON COLUMN public.profiles.deleted_at IS
  'LGPD soft delete: timestamp da requisição. NULL = ativa. Cron remove >30d.';
