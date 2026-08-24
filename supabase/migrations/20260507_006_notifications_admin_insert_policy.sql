-- Trust Layer M9 — fix descoberto no smoke test do PR #19
--
-- A tabela notifications tinha policies de SELECT/UPDATE/DELETE para o owner,
-- mas NENHUMA policy de INSERT. RLS = denied by default → INSERT bloqueada.
--
-- O endpoint /api/admin/trust/override roda no contexto do admin autenticado
-- (não service role) e chama notifyTierChange, que tentava INSERT em notifications.
-- A insert falhava silently (caught + logged como best-effort).
--
-- Resultado: tier mudava + history gravava, mas notification nunca era criada.
-- Doctor não receberia o modal de upgrade nem o registro in-app da promoção.
--
-- Fix: adicionar INSERT policy permitindo admins inserirem notifications de
-- eventos do sistema (trust_tier_upgrade vem dessa rota).
-- Cron `tokens-recalc-cap` usa service role e bypassa RLS — não precisa de policy.

DROP POLICY IF EXISTS "notifications_admin_insert" ON public.notifications;
CREATE POLICY "notifications_admin_insert"
  ON public.notifications FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );
