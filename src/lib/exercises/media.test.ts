import { describe, expect, it } from "vitest";
import {
  cameraOrbitForPreset,
  isHumanReferenceAsset,
  isVideoAsset,
  normalizeCameraPreset,
  normalizePlaybackSpeed,
  resolveExerciseMedia,
} from "./media";

describe("exercise media helpers", () => {
  it("detects video previews", () => {
    expect(isVideoAsset("https://cdn.test/ex/preview.webm")).toBe(true);
    expect(isVideoAsset("https://cdn.test/ex/end.png")).toBe(false);
  });

  it("detects imported human reference assets", () => {
    expect(isHumanReferenceAsset("https://cdn.test/storage/v1/object/public/exercise-assets/seed/remada/0.jpg")).toBe(true);
    expect(isHumanReferenceAsset("https://cdn.test/ex/avatar-preview.webm")).toBe(false);
  });

  it("normalizes camera and speed values", () => {
    expect(normalizeCameraPreset("three-quarter")).toBe("three_quarter");
    expect(cameraOrbitForPreset("side")).toBe("90deg 75deg 3m");
    expect(normalizePlaybackSpeed(10)).toBe(3);
    expect(normalizePlaybackSpeed(0.1)).toBe(0.25);
    expect(normalizePlaybackSpeed(null)).toBe(1);
  });

  it("requires animation_clip before treating a model as animated 3D", () => {
    const media = resolveExerciseMedia({
      model_url: "https://cdn.test/ex/model.glb",
      thumbnail_url: "https://cdn.test/ex/start.png",
      preview_url: "https://cdn.test/ex/preview.webm",
      media_source: "manual_avatar",
      media_review_status: "approved",
    });

    expect(media.hasAnimated3D).toBe(false);
    expect(media.hasMotion2D).toBe(true);
    expect(media.hasAnyVisual).toBe(true);
  });

  it("treats an approved gif preview without thumbnail as visual media", () => {
    const media = resolveExerciseMedia({
      preview_url: "https://cdn.test/ex/chest-press.gif",
      media_source: "custom",
      media_review_status: "approved",
    });

    expect(media.posterUrl).toBeNull();
    expect(media.previewUrl).toContain("chest-press.gif");
    expect(media.hasMotion2D).toBe(true);
    expect(media.hasAnyVisual).toBe(true);
  });

  it("hides free-exercise-db human photos from official media", () => {
    const media = resolveExerciseMedia({
      thumbnail_url: "https://cdn.test/storage/v1/object/public/exercise-assets/seed/lateral-raise/0.jpg",
      preview_url: "https://cdn.test/storage/v1/object/public/exercise-assets/seed/lateral-raise/1.jpg",
      media_source: "free_exercise_db",
      media_review_status: "needs_review",
    });

    expect(media.posterUrl).toBeNull();
    expect(media.previewUrl).toBeNull();
    expect(media.hiddenHumanReference).toBe(true);
    expect(media.hasAnyVisual).toBe(false);
  });

  it("does not show shared/generic animation as exact 3D demo", () => {
    const media = resolveExerciseMedia({
      model_url: "https://cdn.test/ex/model.glb",
      animation_clip: "lateral_raise_shared",
      animation_status: "mixamo_shared",
      media_source: "blender_avatar",
      media_review_status: "approved",
    });

    expect(media.hasAnimated3D).toBe(false);
    expect(media.hasAnyVisual).toBe(false);
  });

  it("does not show needs-review clips as official 3D demos", () => {
    const media = resolveExerciseMedia({
      model_url: "https://cdn.test/ex/model.glb",
      animation_clip: "push_up",
      animation_status: "mixamo_ready",
      media_source: "free_exercise_db",
      media_review_status: "needs_review",
    });

    expect(media.hasAnimated3D).toBe(false);
    expect(media.needsMediaReview).toBe(true);
    expect(media.hasAnyVisual).toBe(false);
  });

  it("resolves explicit still start/end image fallback", () => {
    const media = resolveExerciseMedia({
      image_start_url: "https://cdn.test/ex/start.png",
      image_end_url: "https://cdn.test/ex/end.png",
      camera_preset: "front",
      playback_speed: 0.75,
      media_source: "manual_avatar",
      media_review_status: "approved",
    });

    expect(media.posterUrl).toContain("start.png");
    expect(media.previewUrl).toContain("end.png");
    expect(media.hasStillPair).toBe(true);
    expect(media.cameraPreset).toBe("front");
    expect(media.playbackSpeed).toBe(0.75);
  });
});
