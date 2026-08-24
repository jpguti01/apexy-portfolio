-- Fix 1: Adicionar policy admin pra feature_waitlist
-- Spec: "RLS (insert + select próprio, admin lê tudo)" — faltava admin SELECT
DROP POLICY IF EXISTS waitlist_select_admin ON feature_waitlist;
CREATE POLICY waitlist_select_admin ON feature_waitlist
  FOR SELECT USING (public.get_my_role() = 'admin');

-- Fix 2: Guard explícito quando current_session é NULL em revoke_other_sessions
-- Sem o guard, `id <> NULL` propaga como NULL (nunca TRUE) e nada é deletado
-- silenciosamente — comportamento correto por acidente, mas confuso.
CREATE OR REPLACE FUNCTION revoke_other_sessions()
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth AS $$
DECLARE
  current_session uuid;
  deleted_count integer;
BEGIN
  SELECT id INTO current_session
    FROM auth.sessions
   WHERE user_id = auth.uid()
   ORDER BY updated_at DESC LIMIT 1;

  -- Sem sessão ativa identificada: não há "outras" sessões a revogar
  IF current_session IS NULL THEN
    RETURN 0;
  END IF;

  DELETE FROM auth.sessions
   WHERE user_id = auth.uid()
     AND id <> current_session;

  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END $$;

GRANT EXECUTE ON FUNCTION revoke_other_sessions TO authenticated;
