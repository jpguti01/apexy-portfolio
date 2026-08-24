// Apex Vision v1 — resize de imagem client-side antes do upload.
//
// Objetivo: garantir <2MB pra upload rápido + manter qualidade visual
// pro Claude vision. Default: max 1024px (lado maior) + jpeg quality 0.85.
//
// Uso: chamado pelo VisionCameraModal logo após captura via canvas.

export interface ResizeOpts {
  /** Lado maior em px. Default 1024. */
  maxDim?: number;
  /** Quality JPEG 0-1. Default 0.85. */
  quality?: number;
}

/**
 * Carrega File/Blob como imagem, desenha em canvas com dimensões max,
 * exporta como JPEG blob. Roda só no browser (canvas API).
 */
export async function resizeImage(
  source: Blob | File,
  opts?: ResizeOpts,
): Promise<Blob> {
  const maxDim = opts?.maxDim ?? 1024;
  const quality = opts?.quality ?? 0.85;

  if (typeof window === "undefined") {
    throw new Error("resizeImage only runs in browser");
  }

  const img = await loadImage(source);
  const { width, height } = computeTarget(img.naturalWidth, img.naturalHeight, maxDim);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas_context_unavailable");

  ctx.drawImage(img, 0, 0, width, height);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error("canvas_toblob_failed"));
        else resolve(blob);
      },
      "image/jpeg",
      quality,
    );
  });
}

/**
 * Calcula dimensões alvo mantendo aspect ratio, limitado a maxDim no lado maior.
 * Pura, testável sem browser.
 */
export function computeTarget(
  origW: number,
  origH: number,
  maxDim: number,
): { width: number; height: number } {
  if (origW <= 0 || origH <= 0) return { width: 0, height: 0 };
  if (origW <= maxDim && origH <= maxDim) {
    return { width: origW, height: origH };
  }
  const ratio = origW > origH ? maxDim / origW : maxDim / origH;
  return {
    width: Math.round(origW * ratio),
    height: Math.round(origH * ratio),
  };
}

function loadImage(source: Blob | File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(source);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("image_load_failed"));
    };
    img.src = url;
  });
}
