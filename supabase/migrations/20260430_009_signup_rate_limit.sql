-- Anti-fraude / anti-enumeration: rate limit no /api/register.
--
-- Mitiga A1.1 do review Tema A:
-- - Atacante não pode iterar CPFs pra descobrir quais estão cadastrados
-- - Limita signup spam por IP
--
-- IP é hashado (SHA-256) antes de gravar — não armazenamos PII bruta.

CREATE TABLE IF NOT EXISTS public.signup_attempts (
  id BIGSERIAL PRIMARY KEY,
  ip_hash TEXT NOT NULL,
  outcome TEXT NOT NULL CHECK (outcome IN ('ok', 'duplicate_cpf', 'invalid_cpf', 'other_error')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS signup_attempts_ip_hash_recent_idx
  ON public.signup_attempts (ip_hash, created_at DESC);

-- Função: registra a tentativa + retorna o count na janela.
-- Caller decide se aceita (count <= max) ou rejeita 429.
CREATE OR REPLACE FUNCTION public.record_signup_attempt(
  p_ip_hash TEXT,
  p_outcome TEXT,
  p_window_minutes INT DEFAULT 15
)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  recent_count INT;
BEGIN
  -- Cleanup oportunístico (best-effort): remove rows >24h pra não acumular
  DELETE FROM public.signup_attempts
  WHERE created_at < (now() - INTERVAL '24 hours');

  -- Insere a tentativa atual
  INSERT INTO public.signup_attempts (ip_hash, outcome)
  VALUES (p_ip_hash, p_outcome);

  -- Conta tentativas (incluindo a atual) na janela
  SELECT COUNT(*) INTO recent_count
  FROM public.signup_attempts
  WHERE ip_hash = p_ip_hash
    AND created_at > (now() - (p_window_minutes || ' minutes')::INTERVAL);

  RETURN recent_count;
END;
$$;

COMMENT ON FUNCTION public.record_signup_attempt(TEXT, TEXT, INT) IS
  'Registra tentativa de signup e retorna count na janela. Caller compara com max e responde 429 se excedido.';

-- RLS: só service_role acessa (sem policy = bloqueado por padrão)
ALTER TABLE public.signup_attempts ENABLE ROW LEVEL SECURITY;
