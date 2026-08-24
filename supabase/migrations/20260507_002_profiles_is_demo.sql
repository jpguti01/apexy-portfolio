-- =============================================================
-- profiles.is_demo — flag pra contas/dados ficcionais de venda
-- =============================================================
-- Marca contas dedicadas a apresentações de venda (Marina + Lucas
-- + 12 patients ficcionais). Admin pages (CRM, financeiro, saúde,
-- feedbacks, reviews-reports, configurações/pacientes) filtram
-- via lib/admin/demo-filter pra excluir esses dados das agregações
-- e listagens.
--
-- Default false. Admin pages NÃO mostram demo. Demo doctors usam
-- os dados normalmente — o flag só afeta as queries cross-tenant
-- do admin.
-- =============================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_profiles_is_demo
  ON public.profiles(is_demo) WHERE is_demo = true;

COMMENT ON COLUMN public.profiles.is_demo IS
  'true = conta/dado fictício pra demo de vendas. Excluído das agregações + listagens admin (CRM, financeiro, saúde, feedbacks). Os profiles demo são doctors (Marina/Lucas) + seus patients seedados.';
