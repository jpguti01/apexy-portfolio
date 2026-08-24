"""
Extract 3D pose landmarks from an exercise video using MediaPipe Tasks API.

Usage:
  python extract-pose.py --input tmp/mvp-videos/01-barbell-squat.mp4 \
                        --output tmp/mvp-poses/01-barbell-squat.json

Uses MediaPipe Pose Landmarker (Tasks API, heavy model).
Returns 33 landmarks per frame in world coordinates (meters, hip-centered).
"""
import argparse
import json
import os
import sys

import cv2
import mediapipe as mp
from mediapipe.tasks import python as mp_python
from mediapipe.tasks.python import vision

MODEL_PATH = "assets/mediapipe/pose_landmarker_heavy.task"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--input", required=True)
    ap.add_argument("--output", required=True)
    ap.add_argument("--max-frames", type=int, default=300)
    args = ap.parse_args()

    if not os.path.exists(args.input):
        print(f"ERROR: input video not found: {args.input}", file=sys.stderr)
        sys.exit(1)
    if not os.path.exists(MODEL_PATH):
        print(f"ERROR: model not found at {MODEL_PATH}", file=sys.stderr)
        sys.exit(1)

    cap = cv2.VideoCapture(args.input)
    if not cap.isOpened():
        print(f"ERROR: cannot open video: {args.input}", file=sys.stderr)
        sys.exit(1)

    fps = cap.get(cv2.CAP_PROP_FPS) or 30
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

    print(f"[extract] {args.input}", flush=True)
    print(f"  fps={fps:.1f} {width}x{height} total={total_frames}f", flush=True)

    base_options = mp_python.BaseOptions(model_asset_path=MODEL_PATH)
    options = vision.PoseLandmarkerOptions(
        base_options=base_options,
        running_mode=vision.RunningMode.VIDEO,
        num_poses=1,
        min_pose_detection_confidence=0.5,
        min_pose_presence_confidence=0.5,
        min_tracking_confidence=0.5,
        output_segmentation_masks=False,
    )
    detector = vision.PoseLandmarker.create_from_options(options)

    landmarks_per_frame = []
    frame_idx = 0
    while frame_idx < args.max_frames:
        ok, frame = cap.read()
        if not ok:
            break

        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)
        timestamp_ms = int((frame_idx / fps) * 1000)
        result = detector.detect_for_video(mp_image, timestamp_ms)

        if result.pose_world_landmarks and len(result.pose_world_landmarks) > 0:
            world = [
                [lm.x, lm.y, lm.z, lm.visibility]
                for lm in result.pose_world_landmarks[0]
            ]
            landmarks_per_frame.append({"frame": frame_idx, "world": world})

        if frame_idx % 30 == 0:
            print(f"  frame {frame_idx}/{total_frames}", flush=True)
        frame_idx += 1

    cap.release()
    detector.close()

    out = {
        "fps": fps,
        "frame_count": len(landmarks_per_frame),
        "raw_frames_read": frame_idx,
        "width": width,
        "height": height,
        "source": args.input,
        "landmarks": landmarks_per_frame,
    }

    os.makedirs(os.path.dirname(args.output), exist_ok=True)
    with open(args.output, "w") as f:
        json.dump(out, f)

    detected = len(landmarks_per_frame)
    coverage = (detected / frame_idx * 100) if frame_idx else 0
    print(f"[done] {detected}/{frame_idx} frames with pose ({coverage:.1f}%)", flush=True)
    print(f"  output: {args.output}", flush=True)


if __name__ == "__main__":
    main()
