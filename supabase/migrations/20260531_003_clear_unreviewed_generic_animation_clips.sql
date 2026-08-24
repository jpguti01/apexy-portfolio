-- Clear inherited/generic animation clips from exercises that still need media review.
-- These values are useful for batching, but should not remain as executable demo data
-- because they can make unrelated movements look approved.

UPDATE public.exercise_library
SET
  animation_clip = NULL,
  animation_status = 'needs_custom',
  media_review_notes = concat_ws(
    ' ',
    nullif(media_review_notes, ''),
    'Generic animation clip cleared pending exact avatar review.'
  )
WHERE media_review_status = 'needs_review'
  AND media_source IN ('free_exercise_db', 'unknown')
  AND animation_clip IS NOT NULL;
