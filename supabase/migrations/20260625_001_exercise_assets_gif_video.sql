-- Exercise assets: allow licensed/custom GIF and short video demos.
-- These assets are public-read and written only through service-role scripts.

UPDATE storage.buckets
SET
  file_size_limit = GREATEST(COALESCE(file_size_limit, 0), 26214400),
  allowed_mime_types = ARRAY[
    'image/gif',
    'image/jpeg',
    'image/png',
    'image/webp',
    'model/gltf-binary',
    'video/mp4',
    'video/quicktime',
    'video/webm'
  ]
WHERE id = 'exercise-assets';
