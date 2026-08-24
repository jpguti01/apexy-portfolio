-- ============================================================
-- MIGRATION 007a — Fixes for creator_profiles + feature_flags
-- Follow-up to 20260422_007: address code review findings.
-- ============================================================

-- I1: trigger updated_at em feature_flags (tg_touch_updated_at criada em 005).
DROP TRIGGER IF EXISTS trg_feature_flags_touch ON public.feature_flags;
CREATE TRIGGER trg_feature_flags_touch
  BEFORE UPDATE ON public.feature_flags
  FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();

-- I2: guarda xp >= 0 em creator_profiles (evita regressão de ranking).
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'creator_profiles_xp_non_negative'
  ) THEN
    ALTER TABLE public.creator_profiles
      ADD CONSTRAINT creator_profiles_xp_non_negative CHECK (xp >= 0);
  END IF;
END $$;

-- I3: updated_at em creator_profiles + trigger (handle/bio/links/rank mutam).
ALTER TABLE public.creator_profiles
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

DROP TRIGGER IF EXISTS trg_creator_profiles_touch ON public.creator_profiles;
CREATE TRIGGER trg_creator_profiles_touch
  BEFORE UPDATE ON public.creator_profiles
  FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();
