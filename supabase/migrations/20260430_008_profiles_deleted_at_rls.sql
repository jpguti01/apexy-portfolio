-- LGPD soft delete — bloqueia leitura de profiles após delete.
--
-- Antes deste fix: usuário com `deleted_at != null` ainda podia ler o próprio
-- profile via RLS `profiles_select_own`. Apesar da PII anonimizada, dava acesso
-- ao app — não cumpre LGPD art. 18, VI ("efetivar a exclusão").
--
-- Estratégia:
-- 1. Recreate `profiles_select_own` com filtro `deleted_at IS NULL` (admins
--    continuam vendo TUDO, inclusive deleted, pra audit).
-- 2. Recreate `marketplace_profiles_public_read` com filtro `deleted_at IS NULL`
--    pra evitar listar doctor deletado no /nutricionistas.
-- 3. Service-role (cron, /api/me/delete) ignora RLS — continua funcionando.

-- 1. Profile próprio (paciente/doctor): bloqueia se soft-deleted
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT USING (
    (user_id = auth.uid() AND deleted_at IS NULL)
    OR public.get_my_role() IN ('admin')
    OR (public.get_my_role() = 'doctor' AND deleted_at IS NULL)
  );

-- 2. Marketplace público: nunca lista profile deletado
DROP POLICY IF EXISTS "marketplace_profiles_public_read" ON public.profiles;
CREATE POLICY "marketplace_profiles_public_read"
  ON public.profiles
  FOR SELECT
  TO anon, authenticated
  USING (
    deleted_at IS NULL
    AND EXISTS (
      SELECT 1 FROM public.doctors d
      WHERE d.profile_id = profiles.id
        AND d.is_listed_in_marketplace = true
    )
  );

COMMENT ON POLICY "profiles_select_own" ON public.profiles IS
  'LGPD: profile soft-deleted (deleted_at != null) é invisível pro próprio dono e doctors. Admin vê tudo pra audit.';
