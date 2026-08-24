#!/bin/bash
# MVP runner: video → MediaPipe pose → Blender retarget → GLB+WebM+PNG
# Usage: ./scripts/video-to-glb/run-mvp.sh

set -e

BLENDER="C:/Program Files/Blender Foundation/Blender 4.5/blender.exe"
CHARACTER="assets/blender/apex-character.blend"
VIDEOS_DIR="tmp/mvp-videos"
POSES_DIR="tmp/mvp-poses"
OUTPUT_DIR="tmp/mvp-output"

mkdir -p "$POSES_DIR" "$OUTPUT_DIR"

for video in "$VIDEOS_DIR"/*.mp4; do
  if [ ! -f "$video" ]; then continue; fi

  slug=$(basename "$video" .mp4)
  pose_json="$POSES_DIR/$slug.json"
  glb="$OUTPUT_DIR/$slug.glb"
  webm="$OUTPUT_DIR/$slug.webm"
  png="$OUTPUT_DIR/$slug.png"

  echo ""
  echo "========================================"
  echo "Processing: $slug"
  echo "========================================"

  if [ ! -f "$pose_json" ]; then
    echo "[1/2] Extracting pose..."
    python scripts/video-to-glb/extract-pose.py \
      --input "$video" \
      --output "$pose_json" \
      --max-frames 240
  else
    echo "[1/2] Pose already extracted (cached): $pose_json"
  fi

  echo "[2/2] Retargeting + rendering..."
  "$BLENDER" --background --python scripts/video-to-glb/retarget-and-render.py -- \
    --character "$CHARACTER" \
    --pose "$pose_json" \
    --output-glb "$glb" \
    --output-webm "$webm" \
    --output-png "$png" \
    --resolution 640 \
    --max-duration 5.0

  echo "OK: $slug"
done

echo ""
echo "Done. Outputs in: $OUTPUT_DIR/"
ls -lh "$OUTPUT_DIR"
