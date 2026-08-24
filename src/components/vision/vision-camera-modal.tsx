"use client";

// Apex Vision v1 — modal fullscreen com camera ao vivo + captura.
// Usa MediaDevices.getUserMedia preferindo back camera ('environment').
// Após captura: resize client-side, POST pro /api/vision/scan.

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, Camera as CameraIcon, RefreshCw, Loader2, AlertCircle, Image as ImageIcon } from "lucide-react";
import { resizeImage } from "@/lib/vision/resize-image";
import type { VisionScanResponse } from "@/lib/vision/types";

interface Props {
  onClose: () => void;
  onScanComplete: (result: VisionScanResponse) => void;
}

type Stage = "permission" | "ready" | "captured" | "scanning" | "error";

export function VisionCameraModal({ onClose, onScanComplete }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [stage, setStage] = useState<Stage>("permission");
  const [err, setErr] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // Inicia stream da câmera
  const startStream = useCallback(
    async (mode: "environment" | "user") => {
      try {
        // Para stream anterior
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((t) => t.stop());
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: mode }, width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setStage("ready");
        setErr(null);
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        if (msg.includes("Permission") || msg.includes("denied") || msg.includes("NotAllowed")) {
          setErr("Permissão de câmera negada. Use o botão 'Da galeria' abaixo.");
        } else {
          setErr(`Câmera indisponível: ${msg.slice(0, 100)}`);
        }
        setStage("error");
      }
    },
    [],
  );

  useEffect(() => {
    void startStream(facingMode);
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function swapCamera() {
    const next: "environment" | "user" = facingMode === "environment" ? "user" : "environment";
    setFacingMode(next);
    void startStream(next);
  }

  async function captureFromVideo(): Promise<Blob | null> {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return null;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0);
    return new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/jpeg", 0.92),
    );
  }

  async function handleCapture() {
    const raw = await captureFromVideo();
    if (!raw) {
      setErr("Falha ao capturar imagem.");
      return;
    }
    await scanImage(raw);
  }

  async function handleFilePick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    await scanImage(file);
  }

  async function scanImage(source: Blob | File) {
    setStage("scanning");
    setErr(null);

    try {
      // Para stream pra liberar bateria/sensor
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }

      // Preview imediato
      const url = URL.createObjectURL(source);
      setPreviewUrl(url);

      // Resize pra max 1024px, qualidade 0.85
      const resized = await resizeImage(source, { maxDim: 1024, quality: 0.85 });

      // Upload + scan
      const form = new FormData();
      form.append("image", new File([resized], "scan.jpg", { type: "image/jpeg" }));
      const r = await fetch("/api/vision/scan", { method: "POST", body: form });
      const data = await r.json();
      if (!r.ok) throw new Error(data.message ?? data.error ?? `http_${r.status}`);
      onScanComplete(data as VisionScanResponse);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setErr(msg.slice(0, 200));
      setStage("error");
    }
  }

  if (typeof window === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] bg-black flex flex-col" role="dialog" aria-modal="true">
      {/* Top bar */}
      <div className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between p-4 bg-gradient-to-b from-black/60 to-transparent">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="h-10 w-10 rounded-full bg-black/40 backdrop-blur text-white flex items-center justify-center"
        >
          <X className="h-5 w-5" />
        </button>
        <div className="text-[10px] font-mono uppercase tracking-[0.18em] text-white/80">
          Apex Vision
        </div>
        <button
          type="button"
          onClick={swapCamera}
          aria-label="Trocar câmera"
          disabled={stage === "scanning"}
          className="h-10 w-10 rounded-full bg-black/40 backdrop-blur text-white flex items-center justify-center disabled:opacity-30"
        >
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>

      {/* Viewport */}
      <div className="flex-1 relative overflow-hidden flex items-center justify-center">
        {stage === "scanning" && previewUrl ? (
          <>
            { }
            <img
              src={previewUrl}
              alt="prato capturado"
              className="absolute inset-0 w-full h-full object-cover opacity-60"
            />
            <div className="relative z-10 flex flex-col items-center gap-3 text-white">
              <Loader2 className="h-8 w-8 animate-spin" />
              <span className="text-sm font-medium">Analisando seu prato…</span>
              <span className="text-xs text-white/70 font-mono">
                Apex Vision · ~3s
              </span>
            </div>
          </>
        ) : (
          <video
            ref={videoRef}
            playsInline
            muted
            className="w-full h-full object-cover"
          />
        )}

        {/* Crosshair sutil */}
        {stage === "ready" && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div className="w-72 h-72 rounded-3xl border-2 border-white/30 border-dashed" />
          </div>
        )}
      </div>

      {err && (
        <div className="absolute bottom-32 left-4 right-4 z-20 rounded-2xl border border-red-500/40 bg-red-950/80 backdrop-blur p-3 text-sm text-red-200 flex items-start gap-2">
          <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
          <span>{err}</span>
        </div>
      )}

      {/* Bottom bar */}
      <div className="absolute bottom-0 left-0 right-0 z-10 p-6 pb-[max(env(safe-area-inset-bottom),24px)] bg-gradient-to-t from-black/70 to-transparent">
        <div className="flex items-center justify-center gap-6">
          {/* Galeria fallback */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={stage === "scanning"}
            aria-label="Da galeria"
            className="h-12 w-12 rounded-full bg-white/10 backdrop-blur text-white flex items-center justify-center disabled:opacity-30"
          >
            <ImageIcon className="h-5 w-5" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={handleFilePick}
          />

          {/* Shutter */}
          <button
            type="button"
            onClick={handleCapture}
            disabled={stage !== "ready"}
            aria-label="Tirar foto"
            className="h-20 w-20 rounded-full border-4 border-white bg-white/95 flex items-center justify-center disabled:opacity-50 transition-transform active:scale-95"
          >
            <CameraIcon className="h-8 w-8 text-black" strokeWidth={2.5} />
          </button>

          {/* spacer pra simetria */}
          <div className="h-12 w-12" />
        </div>
        <p className="text-center text-[10px] text-white/60 mt-3 font-mono uppercase tracking-wider">
          {stage === "scanning"
            ? "processando"
            : stage === "ready"
              ? "centralize o prato no quadro"
              : stage === "error"
                ? "permissão negada — use a galeria"
                : "preparando câmera…"}
        </p>
      </div>
    </div>,
    document.body,
  );
}
