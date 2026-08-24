-- Aplicada em prod 2026-04-30 14:23 BRT.
-- Trazida pro código local em sessão posterior.
--
-- Quebra o ciclo profiles <-> doctors:
-- profiles."marketplace_profiles_public_read" fazia EXISTS em doctors,
-- e doctors."doctors_select" faz subquery em profiles. Postgres detecta
-- recursao na policy de profiles.
--
-- Solucao: encapsular o EXISTS numa funcao SECURITY DEFINER. A funcao
-- executa como postgres (BYPASSRLS), entao a query interna em doctors
-- nao dispara as policies de doctors -> nao recursa.

CREATE OR REPLACE FUNCTION public._profile_is_listed_in_marketplace(p_profile_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.doctors d
    WHERE d.profile_id = p_profile_id
      AND d.is_listed_in_marketplace = true
  );
$$;

DROP POLICY IF EXISTS "marketplace_profiles_public_read" ON public.profiles;
CREATE POLICY "marketplace_profiles_public_read" ON public.profiles
  FOR SELECT TO anon, authenticated
  USING (
    deleted_at IS NULL
    AND public._profile_is_listed_in_marketplace(profiles.id)
  );

COMMENT ON POLICY "marketplace_profiles_public_read" ON public.profiles IS
  'Marketplace publico: listing via funcao SECURITY DEFINER pra evitar ciclo profiles<->doctors.';
