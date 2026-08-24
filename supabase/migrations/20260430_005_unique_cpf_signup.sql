-- 1 CPF = 1 conta. Bloqueia registro de múltiplas contas pela mesma pessoa
-- (token farming, abuso de descontos, trial Pro repetido).
--
-- Estratégia:
-- 1. Função `validate_cpf(text)` valida dígitos verificadores brasileiros.
-- 2. UNIQUE INDEX parcial em profiles.cpf WHERE cpf IS NOT NULL — não trava
--    perfis legados sem CPF, mas bloqueia 2 perfis com o mesmo CPF preenchido.
-- 3. Trigger BEFORE INSERT/UPDATE chama validate_cpf. Aceita máscara 000.000.000-00
--    ou só dígitos (normaliza removendo não-dígitos).
-- 4. Idempotente — DROP IF EXISTS em todos os objetos.

-- Garante coluna existir (já criada em 20260428_001 mas defesa em profundidade)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS cpf TEXT;

-- Função de validação CPF (dígitos verificadores)
CREATE OR REPLACE FUNCTION public.validate_cpf(input TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  digits TEXT;
  d INT;
  sum1 INT := 0;
  sum2 INT := 0;
  dv1 INT;
  dv2 INT;
BEGIN
  IF input IS NULL THEN
    RETURN TRUE; -- NULL é permitido (perfis legados)
  END IF;

  digits := regexp_replace(input, '\D', '', 'g');

  IF length(digits) <> 11 THEN
    RETURN FALSE;
  END IF;

  -- Rejeita CPFs notórios (000.000.000-00, 111.111.111-11, etc)
  IF digits ~ '^(\d)\1{10}$' THEN
    RETURN FALSE;
  END IF;

  -- Calcula 1º dígito verificador
  FOR i IN 1..9 LOOP
    sum1 := sum1 + (substring(digits FROM i FOR 1)::INT * (11 - i));
  END LOOP;
  dv1 := (sum1 * 10) % 11;
  IF dv1 = 10 THEN dv1 := 0; END IF;
  IF dv1 <> substring(digits FROM 10 FOR 1)::INT THEN
    RETURN FALSE;
  END IF;

  -- Calcula 2º dígito verificador
  FOR i IN 1..10 LOOP
    sum2 := sum2 + (substring(digits FROM i FOR 1)::INT * (12 - i));
  END LOOP;
  dv2 := (sum2 * 10) % 11;
  IF dv2 = 10 THEN dv2 := 0; END IF;
  IF dv2 <> substring(digits FROM 11 FOR 1)::INT THEN
    RETURN FALSE;
  END IF;

  RETURN TRUE;
END;
$$;

COMMENT ON FUNCTION public.validate_cpf(TEXT) IS
  'Valida CPF brasileiro pelos dígitos verificadores. NULL é permitido (perfis legados). Rejeita CPFs notórios (todos dígitos iguais).';

-- Trigger: normaliza CPF (só dígitos) + valida antes de gravar
CREATE OR REPLACE FUNCTION public.profiles_cpf_normalize_and_validate()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.cpf IS NOT NULL THEN
    -- Normaliza para apenas dígitos (storage canônico)
    NEW.cpf := regexp_replace(NEW.cpf, '\D', '', 'g');

    IF length(NEW.cpf) = 0 THEN
      NEW.cpf := NULL; -- Strings vazias viram NULL
    ELSIF NOT public.validate_cpf(NEW.cpf) THEN
      RAISE EXCEPTION 'CPF inválido: %', NEW.cpf
        USING ERRCODE = '23514'; -- check_violation
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_cpf_validate ON public.profiles;
CREATE TRIGGER profiles_cpf_validate
  BEFORE INSERT OR UPDATE OF cpf ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.profiles_cpf_normalize_and_validate();

-- UNIQUE INDEX parcial — 1 CPF = 1 conta, mas só pra CPFs preenchidos
DROP INDEX IF EXISTS public.profiles_cpf_unique;
CREATE UNIQUE INDEX profiles_cpf_unique
  ON public.profiles (cpf)
  WHERE cpf IS NOT NULL;

COMMENT ON INDEX public.profiles_cpf_unique IS
  'Anti-fraude: bloqueia múltiplas contas com mesmo CPF. NULL permitido para perfis legados.';
