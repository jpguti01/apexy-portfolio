-- Seed / garantia do feature flag "tokens_engagement_enabled".
-- Cria a linha em estado inicial seguro (desligado globalmente, 0% rollout)
-- de forma idempotente.

INSERT INTO public.feature_flags (key, enabled_globally, rollout_pct)
VALUES ('tokens_engagement_enabled', false, 0)
ON CONFLICT (key) DO NOTHING;

-- Operação:
-- Para liberar pra beta interno:
--   UPDATE public.feature_flags
--     SET overrides_profile_ids = array_append(overrides_profile_ids, '<profile-uuid>'),
--         updated_at = now()
--     WHERE key = 'tokens_engagement_enabled';
--
-- Rollout gradual:
--   UPDATE public.feature_flags
--     SET rollout_pct = 10, updated_at = now()
--     WHERE key = 'tokens_engagement_enabled';
