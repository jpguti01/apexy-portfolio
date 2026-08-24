-- Aplicada em prod 2026-04-30 14:21 BRT — ROOT FIX da recursão RLS.
-- Trazida pro código local em sessão posterior.
--
-- get_my_role() não pode fazer SELECT em profiles porque ela é chamada
-- de dentro da policy de SELECT de profiles. Mesmo com SECURITY DEFINER
-- + BYPASSRLS, o detector de recursão do Postgres dispara em runtime
-- quando re-entra no stack de avaliação de policy.
--
-- Solução definitiva: mover o role pro auth.users.raw_app_meta_data
-- (sem RLS, fora da tabela profiles), com trigger pra manter sincronizado.

-- 1. Backfill: copia role atual de profiles pro auth.users.raw_app_meta_data
UPDATE auth.users u
SET raw_app_meta_data = COALESCE(u.raw_app_meta_data, '{}'::jsonb)
                        || jsonb_build_object('role', p.role)
FROM public.profiles p
WHERE p.user_id = u.id AND p.role IS NOT NULL;

-- 2. Trigger: sincroniza role pro auth.users em INSERT e UPDATE OF role.
CREATE OR REPLACE FUNCTION public._sync_role_to_auth_users()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF (TG_OP = 'INSERT' OR NEW.role IS DISTINCT FROM OLD.role) AND NEW.role IS NOT NULL THEN
    UPDATE auth.users
    SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb)
                            || jsonb_build_object('role', NEW.role)
    WHERE id = NEW.user_id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS _sync_role_to_auth_users_trigger ON public.profiles;
CREATE TRIGGER _sync_role_to_auth_users_trigger
AFTER INSERT OR UPDATE OF role ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public._sync_role_to_auth_users();

-- 3. Reescreve get_my_role pra ler de auth.users (sem RLS, sem recursao).
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT raw_app_meta_data ->> 'role' FROM auth.users WHERE id = auth.uid();
$$;

COMMENT ON FUNCTION public.get_my_role() IS
  'Le role de auth.users.raw_app_meta_data (mantido sincronizado por trigger). Evita recursao na policy profiles_select_*.';
