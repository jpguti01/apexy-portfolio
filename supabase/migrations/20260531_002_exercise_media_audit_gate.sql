-- Exercise media audit gate.
-- Human photo matches from free-exercise-db are useful as references, but they must not be
-- treated as the official exercise demo until a reviewer approves/replaces them with avatar media.

ALTER TABLE public.exercise_library
  ADD COLUMN IF NOT EXISTS media_source text DEFAULT 'unknown',
  ADD COLUMN IF NOT EXISTS media_review_status text DEFAULT 'needs_review',
  ADD COLUMN IF NOT EXISTS media_review_notes text;

UPDATE public.exercise_library
SET
  media_source = CASE
    WHEN COALESCE(thumbnail_url, '') LIKE '%/exercise-assets/seed/%'
      OR COALESCE(preview_url, '') LIKE '%/exercise-assets/seed/%'
      OR COALESCE(image_start_url, '') LIKE '%/exercise-assets/seed/%'
      OR COALESCE(image_end_url, '') LIKE '%/exercise-assets/seed/%'
    THEN 'free_exercise_db'
    WHEN model_url IS NOT NULL AND animation_clip IS NOT NULL THEN 'blender_avatar'
    ELSE COALESCE(media_source, 'unknown')
  END,
  media_review_status = CASE
    WHEN COALESCE(thumbnail_url, '') LIKE '%/exercise-assets/seed/%'
      OR COALESCE(preview_url, '') LIKE '%/exercise-assets/seed/%'
      OR COALESCE(image_start_url, '') LIKE '%/exercise-assets/seed/%'
      OR COALESCE(image_end_url, '') LIKE '%/exercise-assets/seed/%'
    THEN 'needs_review'
    WHEN model_url IS NOT NULL AND animation_clip IS NOT NULL THEN 'approved'
    ELSE COALESCE(media_review_status, 'needs_review')
  END,
  media_review_notes = CASE
    WHEN COALESCE(thumbnail_url, '') LIKE '%/exercise-assets/seed/%'
      OR COALESCE(preview_url, '') LIKE '%/exercise-assets/seed/%'
      OR COALESCE(image_start_url, '') LIKE '%/exercise-assets/seed/%'
      OR COALESCE(image_end_url, '') LIKE '%/exercise-assets/seed/%'
    THEN COALESCE(media_review_notes, 'Imported human reference image. Do not show as official demo before exact exercise review/avatar replacement.')
    ELSE media_review_notes
  END;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'exercise_library_media_source_chk'
  ) THEN
    ALTER TABLE public.exercise_library
      ADD CONSTRAINT exercise_library_media_source_chk
      CHECK (media_source IS NULL OR media_source IN
        ('unknown','free_exercise_db','blender_avatar','manual_avatar','stock_avatar','custom'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'exercise_library_media_review_status_chk'
  ) THEN
    ALTER TABLE public.exercise_library
      ADD CONSTRAINT exercise_library_media_review_status_chk
      CHECK (media_review_status IS NULL OR media_review_status IN
        ('needs_review','approved','rejected','avatar_ready'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS exercise_library_media_review_idx
  ON public.exercise_library (media_review_status, media_source);

COMMENT ON COLUMN public.exercise_library.media_source IS
  'Source of visual demo/reference: unknown|free_exercise_db|blender_avatar|manual_avatar|stock_avatar|custom.';
COMMENT ON COLUMN public.exercise_library.media_review_status IS
  'Review gate for visual media. Human reference images should remain needs_review until replaced by exact avatar media.';
COMMENT ON COLUMN public.exercise_library.media_review_notes IS
  'Reviewer notes about mismatches, exact variation requirements, or replacement instructions.';
