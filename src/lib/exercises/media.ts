export type ExerciseCameraPreset =
  | "front"
  | "side"
  | "back"
  | "three_quarter"
  | "top"
  | "low"
  | "free";

export const DEFAULT_CAMERA_PRESET: ExerciseCameraPreset = "three_quarter";
export const DEFAULT_PLAYBACK_SPEED = 1;

const CAMERA_ORBITS: Record<ExerciseCameraPreset, string> = {
  front: "0deg 75deg 3m",
  side: "90deg 75deg 3m",
  back: "180deg 75deg 3m",
  three_quarter: "35deg 75deg 3m",
  top: "0deg 25deg 4m",
  low: "25deg 85deg 3.2m",
  free: "35deg 75deg 3m",
};

export function isVideoAsset(url: string | null | undefined): boolean {
  return !!url && /\.(webm|mp4|mov)(\?|$)/i.test(url);
}

export function isGifAsset(url: string | null | undefined): boolean {
  return !!url && /\.gif(\?|$)/i.test(url);
}

export function isHumanReferenceAsset(url: string | null | undefined): boolean {
  if (!url) return false;
  return /\/exercise-assets\/seed\//i.test(url) || /\/seed\/[^/]+\/[01]\.(jpg|jpeg|png)(\?|$)/i.test(url);
}

export function normalizeCameraPreset(
  preset: string | null | undefined,
): ExerciseCameraPreset {
  if (!preset) return DEFAULT_CAMERA_PRESET;
  const normalized = preset.trim().replace(/-/g, "_") as ExerciseCameraPreset;
  return normalized in CAMERA_ORBITS ? normalized : DEFAULT_CAMERA_PRESET;
}

export function cameraOrbitForPreset(preset: string | null | undefined): string {
  return CAMERA_ORBITS[normalizeCameraPreset(preset)];
}

export function normalizePlaybackSpeed(speed: number | null | undefined): number {
  if (typeof speed !== "number" || !Number.isFinite(speed)) return DEFAULT_PLAYBACK_SPEED;
  return Math.min(3, Math.max(0.25, speed));
}

export interface ExerciseMediaSource {
  model_url?: string | null;
  animation_clip?: string | null;
  animation_status?: string | null;
  camera_preset?: string | null;
  playback_speed?: number | null;
  preview_url?: string | null;
  thumbnail_url?: string | null;
  image_start_url?: string | null;
  image_end_url?: string | null;
  media_source?: string | null;
  media_review_status?: string | null;
}

export interface ResolvedExerciseMedia {
  modelUrl: string | null;
  animationClip: string | null;
  cameraPreset: ExerciseCameraPreset;
  playbackSpeed: number;
  posterUrl: string | null;
  previewUrl: string | null;
  hasAnimated3D: boolean;
  hasMotion2D: boolean;
  hasStillPair: boolean;
  hasAnyVisual: boolean;
  hiddenHumanReference: boolean;
  needsMediaReview: boolean;
}

export function resolveExerciseMedia(source: ExerciseMediaSource): ResolvedExerciseMedia {
  const rawPreviewUrl = source.preview_url ?? source.image_end_url ?? null;
  const rawPosterUrl = source.image_start_url ?? source.thumbnail_url ?? null;
  const hasHumanReference =
    source.media_source === "free_exercise_db" ||
    isHumanReferenceAsset(rawPreviewUrl) ||
    isHumanReferenceAsset(rawPosterUrl);
  const isApprovedReview =
    source.media_review_status === "approved" || source.media_review_status === "avatar_ready";
  const isAvatarSource =
    source.media_source === "blender_avatar" ||
    source.media_source === "manual_avatar" ||
    source.media_source === "stock_avatar" ||
    source.media_source === "custom";
  const isApprovedAvatar = isApprovedReview && isAvatarSource;
  const canShow2D = isApprovedReview && !hasHumanReference;
  const previewUrl = canShow2D ? rawPreviewUrl : null;
  const posterUrl = canShow2D ? rawPosterUrl : null;
  const animationClip = source.animation_clip ?? null;
  const animationIsKnownMismatch =
    source.animation_status === "mixamo_shared" ||
    source.animation_status === "needs_custom" ||
    source.animation_status === "unmapped" ||
    source.animation_status === "failed";
  const hasMotion2D = isVideoAsset(previewUrl) || isGifAsset(previewUrl);
  const hasStillPair = !!posterUrl && !!previewUrl && !hasMotion2D && posterUrl !== previewUrl;
  const hasPreviewOnly = !!previewUrl && !posterUrl;
  const hasAnimated3D =
    isApprovedAvatar && !!source.model_url && !!animationClip && !animationIsKnownMismatch;

  return {
    modelUrl: hasAnimated3D ? source.model_url ?? null : null,
    animationClip: hasAnimated3D ? animationClip : null,
    cameraPreset: normalizeCameraPreset(source.camera_preset),
    playbackSpeed: normalizePlaybackSpeed(source.playback_speed),
    posterUrl,
    previewUrl,
    hasAnimated3D,
    hasMotion2D,
    hasStillPair,
    hasAnyVisual: hasAnimated3D || hasMotion2D || hasStillPair || !!posterUrl || hasPreviewOnly,
    hiddenHumanReference: hasHumanReference,
    needsMediaReview: hasHumanReference || source.media_review_status === "needs_review",
  };
}
