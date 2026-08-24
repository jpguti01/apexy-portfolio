-- supabase/migrations/20260426_004_seed_catalog_social_feature_flag.sql
--
-- Seed da feature flag catalog_social_enabled em estado seguro (off, 0% rollout).
-- Idempotente via ON CONFLICT (key) DO NOTHING.
--
-- Cobre a camada social do catálogo (Fase 2): comentários, follow, feed
-- seguindo, /@handle. A tabela public.feature_flags (criada em 007) não tem
-- coluna description, então o INSERT usa apenas (key, enabled_globally, rollout_pct).

INSERT INTO public.feature_flags (key, enabled_globally, rollout_pct)
VALUES ('catalog_social_enabled', false, 0)
ON CONFLICT (key) DO NOTHING;

-- Operação:
-- Beta interno:
--   UPDATE public.feature_flags
--     SET overrides_profile_ids = array_append(overrides_profile_ids, '<profile-uuid>'),
--         updated_at = now()
--     WHERE key = 'catalog_social_enabled';
--
-- Rollout:
--   UPDATE public.feature_flags
--     SET rollout_pct = 10, updated_at = now()
--     WHERE key = 'catalog_social_enabled';
