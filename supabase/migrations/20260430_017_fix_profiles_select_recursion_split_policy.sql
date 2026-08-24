-- Aplicada em prod 2026-04-30 14:20 BRT.
-- Trazida pro código local em sessão posterior.
--
-- Tentativa #2 do fix de RLS recursion (ver _016).
-- Estratégia: separar policy em 2 (self / privileged) pra que o caso
-- comum (user lê próprio profile) não dispare get_my_role().

-- 1. Reverte get_my_role pra versão sql simples (plpgsql não driblou o detector).
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE user_id = auth.uid();
$$;

-- 2. Remove a policy unica que misturava self + privileged (causava recursao).
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;

-- 3. Policy pra propria row do user — NAO chama get_my_role, nao recursa.
--    Mantem o filtro deleted_at IS NULL pra LGPD.
CREATE POLICY "profiles_select_self" ON public.profiles
  FOR SELECT USING (
    user_id = auth.uid() AND deleted_at IS NULL
  );

-- 4. Policy pra admin/doctor lerem rows alheias.
--    O filtro user_id <> auth.uid() garante que get_my_role() seja chamado
--    SO em rows que nao sao do proprio caller. A inner SELECT da funcao
--    (que busca o profile do CALLER) cai na policy profiles_select_self
--    acima, que nao chama get_my_role — sem recursao.
CREATE POLICY "profiles_select_privileged" ON public.profiles
  FOR SELECT USING (
    user_id <> auth.uid()
    AND (
      public.get_my_role() = 'admin'
      OR (public.get_my_role() = 'doctor' AND deleted_at IS NULL)
    )
  );

COMMENT ON POLICY "profiles_select_self" ON public.profiles IS
  'LGPD: user ve proprio profile nao-deletado. Sem chamada a get_my_role pra evitar recursao.';

COMMENT ON POLICY "profiles_select_privileged" ON public.profiles IS
  'Admin ve tudo, doctor ve nao-deletados. user_id <> auth.uid() garante que get_my_role() so seja chamado em rows alheias.';
