ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS reduce_motion_override TEXT
    CHECK (reduce_motion_override IS NULL OR reduce_motion_override IN ('off','on'));

COMMENT ON COLUMN public.profiles.reduce_motion_override IS
  'Override do prefers-reduced-motion do OS. NULL = segue OS. ''off'' = motion ON sempre. ''on'' = motion OFF sempre.';
