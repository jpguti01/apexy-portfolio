-- supabase/migrations/20260506_003_marketplace_rls.sql
-- ============================================================
-- MIGRATION 003 — Marketplace M1: RLS pra faixa='expert' + mpv policies + GRANTs
--
-- Renumerada de _002 (colidia com 20260506_002_marketplace_attribution).
-- Conta: a migration 002 (attribution) já habilitou RLS deny-all em
-- marketplace_post_views. Esta migration adiciona as policies e GRANTs.
--
-- DESIGN — defesa de faixa='expert' funciona em camadas:
-- 1. Policy RESTRICTIVE FOR INSERT bloqueia INSERT com faixa='expert' por não-doctor
-- 2. Policy RESTRICTIVE FOR UPDATE bloqueia UPDATE pra faixa='expert' por não-doctor
--    (impede escalation pós-INSERT)
-- 3. Admin escape hatch: profiles.role='admin' passa em ambos checks (admin
--    pode criar/editar conteúdo expert pra moderação manual)
--
-- AS RESTRICTIVE: combina com AND junto com policies PERMISSIVE existentes
-- (content_items_insert_own, content_items_update_own, content_items_admin_all).
-- ============================================================

-- INSERT defense

DROP POLICY IF EXISTS "content_items_insert_with_faixa" ON public.content_items;

CREATE POLICY "content_items_insert_with_faixa" ON public.content_items
  AS RESTRICTIVE
  FOR INSERT TO authenticated
  WITH CHECK (
    faixa = 'community'
    OR (
      faixa = 'expert'
      AND EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.id = creator_id AND p.role = 'doctor'
      )
    )
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = auth.uid() AND p.role = 'admin'
    )
  );

-- UPDATE defense (impede paciente fazer INSERT community + UPDATE expert)

DROP POLICY IF EXISTS "content_items_update_faixa_guard" ON public.content_items;

CREATE POLICY "content_items_update_faixa_guard" ON public.content_items
  AS RESTRICTIVE
  FOR UPDATE TO authenticated
  WITH CHECK (
    faixa = 'community'
    OR (
      faixa = 'expert'
      AND EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.id = creator_id AND p.role = 'doctor'
      )
    )
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = auth.uid() AND p.role = 'admin'
    )
  );

-- marketplace_post_views: RLS já habilitada na migration 002 (deny-all interim).
-- Adiciona policies + GRANTs.

DROP POLICY IF EXISTS "mpv_insert_anon" ON public.marketplace_post_views;
DROP POLICY IF EXISTS "mpv_select_owner" ON public.marketplace_post_views;

CREATE POLICY "mpv_insert_anon" ON public.marketplace_post_views
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "mpv_select_owner" ON public.marketplace_post_views
  FOR SELECT TO authenticated
  USING (
    doctor_id IN (
      SELECT d.id FROM public.doctors d
      JOIN public.profiles p ON p.id = d.profile_id
      WHERE p.user_id = auth.uid()
    )
  );

-- GRANTs: padrão do projeto exige GRANT explícito mesmo com RLS habilitada
-- (referência: 20260424_004_fix_feature_flags_select_grant.sql).

GRANT INSERT ON public.marketplace_post_views TO anon, authenticated;
GRANT SELECT ON public.marketplace_post_views TO authenticated;
