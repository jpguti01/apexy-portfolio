"use client";

import dynamic from "next/dynamic";
import { ExerciseThumb } from "@/components/exercises/exercise-thumb";
import { resolveExerciseMedia } from "@/lib/exercises/media";

const Exercise3DViewer = dynamic(
  () => import("@/components/exercises/exercise-3d-viewer").then((m) => m.Exercise3DViewer),
  { ssr: false, loading: () => null }
);

interface Props {
  modelUrl: string | null;
  animationClip?: string | null;
  animationStatus?: string | null;
  cameraPreset?: string | null;
  speed?: number | null;
  previewUrl?: string | null;
  thumbnailUrl: string | null;
  imageStartUrl?: string | null;
  imageEndUrl?: string | null;
  mediaSource?: string | null;
  mediaReviewStatus?: string | null;
  instructions?: string[] | null;
  exerciseName: string;
  muscleGroup?: string | null;
  equipment?: string | null;
}

export function Exercise3DHero({
  modelUrl,
  animationClip,
  animationStatus,
  cameraPreset,
  speed,
  previewUrl,
  thumbnailUrl,
  imageStartUrl,
  imageEndUrl,
  mediaSource,
  mediaReviewStatus,
  instructions,
  exerciseName,
  muscleGroup,
  equipment,
}: Props) {
  const media = resolveExerciseMedia({
    model_url: modelUrl,
    animation_clip: animationClip,
    animation_status: animationStatus,
    camera_preset: cameraPreset,
    playback_speed: speed,
    preview_url: previewUrl,
    thumbnail_url: thumbnailUrl,
    image_start_url: imageStartUrl,
    image_end_url: imageEndUrl,
    media_source: mediaSource,
    media_review_status: mediaReviewStatus,
  });

  return (
    <div
      className="relative w-full h-[70vh] overflow-hidden"
      style={{
        background: "radial-gradient(ellipse at center, #22232a 0%, #1a1a1f 70%)",
      }}
    >
      {media.hasAnyVisual ? (
        <Exercise3DViewer
          modelUrl={media.modelUrl}
          animationClip={media.animationClip}
          cameraPreset={media.cameraPreset}
          speed={media.playbackSpeed}
          posterUrl={media.posterUrl}
          previewUrl={media.previewUrl}
          instructions={instructions}
          alt={exerciseName}
          className="w-full h-full bg-transparent rounded-none overflow-hidden"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center">
          <ExerciseThumb
            src={thumbnailUrl}
            name={exerciseName}
            muscleGroup={muscleGroup}
            equipment={equipment}
            size={240}
            className="rounded-card border border-[var(--color-border)] bg-app-bg"
          />
        </div>
      )}
    </div>
  );
}
