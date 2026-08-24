-- Fix: feature_flags tinha GRANT ALL exceto SELECT para anon/authenticated.
-- A policy RLS "feature_flags_select_all" (qual=true) era inofensiva sem GRANT SELECT
-- e a rota /catalogo retornava 404 via isFeatureEnabled mesmo com enabled_globally=true.
-- Aqui concedemos SELECT para os roles que leem e revogamos writes (admin-only via policy).

GRANT SELECT ON public.feature_flags TO anon, authenticated;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
  ON public.feature_flags FROM anon, authenticated;
