"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import {
  cameraOrbitForPreset,
  normalizePlaybackSpeed,
  type ExerciseCameraPreset,
} from "@/lib/exercises/media";
import { Exercise3DFallback } from "./exercise-3d-fallback";

const ModelViewerScript = dynamic(
  async () => {
    try {
      await import("@google/model-viewer");
    } catch (err) {

      console.error("[Exercise3DViewer] failed to load @google/model-viewer:", err);
    }
    return { default: () => null };
  },
  { ssr: false, loading: () => null },
);

interface Props {
  modelUrl: string | null;
  animationClip?: string | null;
  cameraPreset?: ExerciseCameraPreset | string | null;
  speed?: number | null;
  posterUrl?: string | null;
  previewUrl?: string | null;
  instructions?: string[] | null;
  alt: string;
  className?: string;
}

function detectWebGL(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      canvas.getContext("webgl2") ||
      canvas.getContext("webgl") ||
      canvas.getContext("experimental-webgl"),
    );
  } catch {
    return false;
  }
}

export function Exercise3DViewer({
  modelUrl,
  animationClip,
  cameraPreset,
  speed,
  posterUrl,
  previewUrl,
  instructions,
  alt,
  className,
}: Props) {
  const [webglOk, setWebglOk] = useState<boolean | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const hasAnimated3D = !!modelUrl && !!animationClip;
  const playbackSpeed = normalizePlaybackSpeed(speed);
  const cameraOrbit = cameraOrbitForPreset(cameraPreset);

  useEffect(() => {
    const ok = detectWebGL();
    setWebglOk(ok);
    if (!ok) {

      console.warn("[Exercise3DViewer] WebGL not available; falling back to 2D media.");
    }
  }, []);

  useEffect(() => {
    setLoadError(null);
  }, [modelUrl, animationClip]);

  if (loadError || webglOk === false || !modelUrl || !hasAnimated3D) {
    return (
      <Exercise3DFallback
        reason={
          loadError || !modelUrl
            ? "no-model"
            : webglOk === false
              ? "no-webgl"
              : "no-animation"
        }
        posterUrl={posterUrl ?? null}
        previewUrl={previewUrl ?? null}
        instructions={instructions ?? null}
        alt={alt}
        className={className}
      />
    );
  }

  if (webglOk === null) {
    return (
      <Exercise3DFallback
        reason="loading"
        posterUrl={posterUrl ?? null}
        previewUrl={previewUrl ?? null}
        instructions={instructions ?? null}
        alt={alt}
        className={className}
      />
    );
  }

  return (
    <div
      className={className ?? "w-full aspect-square rounded-card overflow-hidden relative"}
      style={{
        background: "radial-gradient(ellipse at center, #22232a 0%, #0f1119 70%)",
      }}
    >
      <ModelViewerScript />
      <model-viewer
        src={modelUrl}
        poster={posterUrl ?? undefined}
        alt={alt}
        camera-controls
        auto-rotate
        auto-rotate-delay="0"
        rotation-per-second="20deg"
        autoplay
        animation-name={animationClip ?? undefined}
        time-scale={playbackSpeed}
        loading="eager"
        reveal="auto"
        interaction-prompt="when-focused"
        shadow-intensity="1"
        exposure="1.1"
        environment-image="neutral"
        camera-orbit={cameraOrbit}
        min-camera-orbit="auto auto 1.5m"
        max-camera-orbit="auto auto 5m"
        onError={() => {

          console.error("[Exercise3DViewer] model-viewer error event for", modelUrl);
          setLoadError("model-load-error");
        }}
        style={{ width: "100%", height: "100%", background: "transparent", display: "block" }}
      />
    </div>
  );
}
