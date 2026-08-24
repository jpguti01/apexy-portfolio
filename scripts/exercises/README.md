# Exercise Pipeline Scripts

Three Node scripts + one CSV manage the exercise catalog from source-of-truth to live Supabase.

## Files

- `exercises-catalog.csv` — source of truth, pipe-delimited, 28 columns, 1 row per exercise
- `parse-csv.mjs` — parser + validator; exports `parseExercisesCsv(path)` and `validateRow(row)`
- `parse-csv.test.mjs` — vitest tests for parser
- `seed-batch.mjs` — upsert CSV into `exercise_library` (idempotent via slug)
- `render-assets.mjs` — invoke Blender per row, upload to Storage, update DB

## Env vars required

```
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=...
BLENDER_BIN=blender   # optional, default "blender" in PATH
```

Source from `.env.local` before running.

## Workflow

### 1. Edit catalog

Open `exercises-catalog.csv`. Add or modify rows. Each row needs:
- Required: `slug`, `name`, `muscle_group`, `required_tier`
- Recommended: all metadata columns

Run validator:

```bash
npx vitest run scripts/exercises/parse-csv.test.mjs
```

### 2. Seed DB

```bash
# Dry-run preview
node scripts/exercises/seed-batch.mjs --dry-run

# Live
node scripts/exercises/seed-batch.mjs
```

Idempotent via `ON CONFLICT (slug) DO UPDATE`.

### 3. Render assets (requires Blender + apex-character.blend)

```bash
# Single exercise
node scripts/exercises/render-assets.mjs --slug=supino-reto-com-barra

# Batch
node scripts/exercises/render-assets.mjs --all
```

Per slug:
- Skips if already has `preview_url + model_url` in DB
- Skips if mixamo FBX not present
- Renders WebM + GLB + PNG via Blender CLI
- Validates size limits (1MB WebM / 1.5MB GLB), aborts row if exceeded
- Uploads to `exercise-assets` bucket
- Updates DB row with public URLs
- Cleans tmp dir

## Troubleshooting

- **CSV errors on seed**: validator output tells you row N and column
- **Render skipped (no animation)**: download FBX from Mixamo, place at `assets/mixamo/<id>.fbx`
- **Asset too large**: edit `render-template.py` to lower duration or resolution
- **Upload 403**: confirm `SUPABASE_SERVICE_ROLE_KEY` set (not anon key)
- **Already exists in storage**: rendering uses `upsert: true` so it overwrites — DB check is the skip gate

## Pipeline order

1. Edit CSV
2. `parse-csv.test.mjs` passes
3. `seed-batch.mjs` runs
4. (Asset production — Fase 3B) `render-assets.mjs` runs
5. `exercises_media_enabled` flag flipped on

## Custom GIF/video demos

Use this when Apexy owns the media or has explicit license to use it. Do not use this
to copy GIFs/videos from third-party exercise sites without permission.

Create a manifest:

```json
[
  {
    "slug": "supino-inclinado-com-barra",
    "file": "assets/exercise-media/supino-inclinado-com-barra.gif",
    "thumbnail": "assets/exercise-media/supino-inclinado-com-barra.jpg",
    "source": "own_recording"
  }
]
```

Run:

```bash
node scripts/exercises/upload-media-manifest.mjs assets/exercise-media/manifest.json --dry-run
node scripts/exercises/upload-media-manifest.mjs assets/exercise-media/manifest.json
```

The script uploads to the `exercise-assets` bucket and updates `preview_url`,
`thumbnail_url`, `demo_video_url` for video files, `media_source = custom`, and
`media_review_status = approved`.
