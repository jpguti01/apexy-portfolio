-- Exercise media runtime contract.
-- Makes the 3D player explicit: model_url + animation_clip + camera_preset + playback_speed.
-- Keeps legacy 2D fields working while adding named start/end fallback images.

ALTER TABLE public.exercise_library
  ADD COLUMN IF NOT EXISTS animation_clip text,
  ADD COLUMN IF NOT EXISTS camera_preset text DEFAULT 'three_quarter',
  ADD COLUMN IF NOT EXISTS playback_speed numeric(4,2) DEFAULT 1.00,
  ADD COLUMN IF NOT EXISTS image_start_url text,
  ADD COLUMN IF NOT EXISTS image_end_url text;

UPDATE public.exercise_library
SET
  animation_clip = COALESCE(animation_clip, mixamo_animation_id),
  camera_preset = COALESCE(camera_preset, 'three_quarter'),
  playback_speed = COALESCE(playback_speed, 1.00),
  image_start_url = COALESCE(image_start_url, thumbnail_url),
  image_end_url = COALESCE(
    image_end_url,
    CASE
      WHEN preview_url IS NOT NULL
       AND preview_url !~* '\.(webm|mp4|mov)(\?|$)'
      THEN preview_url
      ELSE NULL
    END
  );

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'exercise_library_camera_preset_chk'
  ) THEN
    ALTER TABLE public.exercise_library
      ADD CONSTRAINT exercise_library_camera_preset_chk
      CHECK (
        camera_preset IS NULL OR camera_preset IN
        ('front','side','back','three_quarter','top','low','free')
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'exercise_library_playback_speed_chk'
  ) THEN
    ALTER TABLE public.exercise_library
      ADD CONSTRAINT exercise_library_playback_speed_chk
      CHECK (playback_speed IS NULL OR (playback_speed >= 0.25 AND playback_speed <= 3.00));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS exercise_library_media_ready_idx
  ON public.exercise_library (animation_clip)
  WHERE model_url IS NOT NULL OR preview_url IS NOT NULL OR image_start_url IS NOT NULL;

COMMENT ON COLUMN public.exercise_library.animation_clip IS
  'Nome/id do clip de animacao embutido no GLB. Sem clip, o front cai para demo 2D.';
COMMENT ON COLUMN public.exercise_library.camera_preset IS
  'Preset de camera para model-viewer: front|side|back|three_quarter|top|low|free.';
COMMENT ON COLUMN public.exercise_library.playback_speed IS
  'Multiplicador da velocidade do clip 3D no model-viewer.';
COMMENT ON COLUMN public.exercise_library.image_start_url IS
  'Imagem estatica da posicao inicial do exercicio, fallback 2D.';
COMMENT ON COLUMN public.exercise_library.image_end_url IS
  'Imagem estatica da posicao final do exercicio, fallback 2D.';
