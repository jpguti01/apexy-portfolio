-- Design 2.0 — accent preference for the variable accent (lime/orange/teal/purple).
-- Nullable: when NULL, the UI falls back to specialty-based default
-- (nutricionista=lime, personal=orange) or just lime for patients.
-- Idempotent.

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'profiles'
      AND column_name = 'accent_preference'
  ) THEN
    ALTER TABLE public.profiles
      ADD COLUMN accent_preference text NULL
      CHECK (accent_preference IS NULL OR accent_preference IN ('lime','orange','teal','purple','red'));
    COMMENT ON COLUMN public.profiles.accent_preference IS
      'Design 2.0 accent variant. NULL = use specialty default. Active only when data-design="2.0" flag is on.';
  END IF;
END $$;
