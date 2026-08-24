import Image from "next/image";

/**
 * Logo Apexy compartilhada — usa o wordmark oficial da marca
 * (`public/brand/apexy-wordmark-t.png`).
 *
 * Renderizado via Next.js Image pra otimizacao automatica. Em HTML/CSS
 * o halo de antialiasing do PNG nao e perceptivel (diferente do
 * @vercel/og runtime que tem rendering limitado).
 *
 * Aspect ratio do wordmark: ~5.54:1 (width:height).
 */

const ASPECT_RATIO = 5.54;

export function BrandLogo({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const height = size === "sm" ? 22 : size === "lg" ? 36 : 28;
  const width = Math.round(height * ASPECT_RATIO);

  return (
    <Image
      src="/brand/apexy-wordmark-t.png"
      alt="Apexy"
      width={width}
      height={height}
      priority
      className="object-contain"
      style={{ height: `${height}px`, width: "auto" }}
    />
  );
}
