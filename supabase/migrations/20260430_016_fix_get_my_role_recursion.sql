-- Aplicada em prod 2026-04-30 14:19 BRT (incidente RLS recursion 42P17).
-- Trazida pro código local em sessão posterior pra ambientes futuros
-- (preview/staging) aplicarem na ordem certa.
--
-- HISTÓRICO: a migration _008_profiles_deleted_at_rls criou
-- profiles_select_own que chama get_my_role() — função que faz SELECT em
-- profiles. Postgres detecta isso como recursão e bloqueia (42P17),
-- impedindo qualquer leitura de profile = login quebrado.
--
-- Tentativa #1 (esta migration): plpgsql + SET LOCAL row_security = off
-- pra "sair do contexto de policy". NÃO funcionou — detector estático
-- de recursão dispara antes do runtime. Ver _017 e _018 pra fix definitivo.

CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _role text;
BEGIN
  SET LOCAL row_security = off;
  SELECT role INTO _role FROM public.profiles WHERE user_id = auth.uid();
  RETURN _role;
END;
$$;

COMMENT ON FUNCTION public.get_my_role() IS
  'Retorna role do user autenticado. plpgsql + SET LOCAL row_security = off evita recursao na policy profiles_select_own.';
