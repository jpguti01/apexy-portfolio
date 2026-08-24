-- Seed / garantia do feature flag "catalog_enabled".
-- A linha é criada pela migração 007; aqui reafirmamos o estado inicial seguro
-- (desligado globalmente, 0% rollout) de forma idempotente.

INSERT INTO public.feature_flags (key, enabled_globally, rollout_pct)
VALUES ('catalog_enabled', false, 0)
ON CONFLICT (key) DO NOTHING;

-- Comentário de operação:
-- Para liberar o catálogo em produção:
--   UPDATE public.feature_flags
--     SET rollout_pct = 10, updated_at = now()
--     WHERE key = 'catalog_enabled';
--
-- Para overrides individuais (lista de beta testers):
--   UPDATE public.feature_flags
--     SET overrides_profile_ids = array_append(overrides_profile_ids, '<profile-uuid>'),
--         updated_at = now()
--     WHERE key = 'catalog_enabled';
