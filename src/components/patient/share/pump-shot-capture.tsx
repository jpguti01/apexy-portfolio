"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Camera, X } from "lucide-react";

interface Props {
  open: boolean;
  onClose: () => void;
  onCapture: (dataUrl: string) => void;
}

export function PumpShotCapture({ open, onClose, onCapture }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 1080 }, height: { ideal: 1920 } },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch (e) {
        setError("Não foi possível acessar a câmera. Você pode pular e usar o fundo padrão.");
        console.error(e);
      }
    })();
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [open]);

  function capture() {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const vAspect = video.videoWidth / video.videoHeight;
    const cAspect = 1080 / 1920;
    let sx = 0, sy = 0, sw = video.videoWidth, sh = video.videoHeight;
    if (vAspect > cAspect) {
      sw = video.videoHeight * cAspect;
      sx = (video.videoWidth - sw) / 2;
    } else {
      sh = video.videoWidth / cAspect;
      sy = (video.videoHeight - sh) / 2;
    }
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, 1080, 1920);
    onCapture(canvas.toDataURL("image/jpeg", 0.85));
  }

  if (!open || !mounted) return null;

  const content = (
    <div
      className="bg-black flex flex-col"
      style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, zIndex: 10010 }}
    >
      <header className="absolute top-0 left-0 right-0 z-10 flex justify-between items-center p-4">
        <button onClick={onClose} className="w-10 h-10 rounded-full bg-black/40 text-white flex items-center justify-center" aria-label="Fechar câmera">
          <X size={20} />
        </button>
      </header>

      {error ? (
        <div className="flex-1 flex flex-col items-center justify-center text-white p-8 text-center gap-4">
          <p className="text-base">{error}</p>
          <button onClick={onClose} className="h-12 px-8 rounded-full bg-brand-primary text-app-bg font-semibold">Voltar</button>
        </div>
      ) : (
        <>
          <video ref={videoRef} playsInline muted className="flex-1 object-cover w-full h-full" />
          <footer className="absolute bottom-0 left-0 right-0 p-8 flex justify-center">
            <button
              onClick={capture}
              className="w-20 h-20 rounded-full bg-white border-4 border-brand-primary flex items-center justify-center active:scale-95 transition-transform"
              aria-label="Tirar foto"
            >
              <Camera size={28} className="text-app-bg" />
            </button>
          </footer>
        </>
      )}
    </div>
  );

  return createPortal(content, document.body);
}
