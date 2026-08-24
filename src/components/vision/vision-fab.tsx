"use client";

// Apex Vision v1 — FAB câmera. Posicionado ao lado do VoiceFab em /hoje.
// Abre VisionCameraModal → após scan, troca pra VisionResultModal → salva.

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Camera } from "lucide-react";
import { VisionCameraModal } from "./vision-camera-modal";
import { VisionResultModal } from "./vision-result-modal";
import { celebrate } from "@/lib/feedback/celebrations";
import type { VisionScanResponse } from "@/lib/vision/types";

interface Props {
  /** Esconde em rotas onde não faz sentido. */
  hidden?: boolean;
  /** Override de posição quando precisa coabitar com VoiceFab. Default: bottom-32 right-4 */
  positionClass?: string;
}

export function VisionFab({ hidden, positionClass }: Props) {
  const router = useRouter();
  const [stage, setStage] = useState<"idle" | "camera" | "result">("idle");
  const [scan, setScan] = useState<VisionScanResponse | null>(null);

  function handleOpen() {
    setStage("camera");
  }

  function handleClose() {
    setStage("idle");
    setScan(null);
  }

  function handleScanComplete(result: VisionScanResponse) {
    setScan(result);
    setStage("result");
  }

  function handleRetake() {
    setScan(null);
    setStage("camera");
  }

  function handleSaved(_foodLogId: string) {
    try {
      celebrate("medium");
    } catch {
      // ignora se celebrate não disponível no ambiente
    }
    setStage("idle");
    setScan(null);
    // Refresh /hoje pra MealsTrackerCard mostrar novo log
    router.refresh();
  }

  if (hidden) return null;

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        aria-label="Escanear refeição com câmera"
        className={`fixed z-40 h-14 w-14 rounded-full shadow-2xl flex items-center justify-center transition-transform active:scale-95 ${
          positionClass ?? "bottom-[15rem] right-4 md:right-6"
        }`}
        style={{
          background: "linear-gradient(135deg, var(--color-primary) 0%, color-mix(in oklab, var(--color-primary) 70%, transparent) 100%)",
          color: "#0a0a0a",
          boxShadow: "0 12px 32px -8px rgba(var(--color-primary-rgb), 0.5)",
        }}
      >
        <Camera className="h-6 w-6" strokeWidth={2.5} />
      </button>

      {stage === "camera" && (
        <VisionCameraModal
          onClose={handleClose}
          onScanComplete={handleScanComplete}
        />
      )}

      {stage === "result" && scan && (
        <VisionResultModal
          scan={scan}
          onClose={handleClose}
          onRetake={handleRetake}
          onSaved={handleSaved}
        />
      )}
    </>
  );
}
