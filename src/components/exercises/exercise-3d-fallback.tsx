"use client";

import { useEffect, useState } from "react";
import { Loader2, MonitorOff, Sparkles } from "lucide-react";
import Image from "next/image";
import { isHumanReferenceAsset, isVideoAsset } from "@/lib/exercises/media";

interface Props {
  reason: "no-webgl" | "no-model" | "no-animation" | "loading";
  posterUrl: string | null;
  previewUrl?: string | null;
  instructions?: string[] | null;
  alt: string;
  className?: string;
}

const MESSAGES: Record<Props["reason"], { icon: typeof Sparkles; title: string; subtitle: string }> = {
  "no-webgl": {
    icon: MonitorOff,
    title: "Demo 3D indisponivel neste dispositivo",
    subtitle: "A demonstracao em GIF/video e as instrucoes seguem disponiveis quando houver midia aprovada.",
  },
  "no-model": {
    icon: Sparkles,
    title: "Referencia visual indisponivel",
    subtitle: "Use as instrucoes tecnicas abaixo e confirme a execucao com o profissional responsavel.",
  },
  "no-animation": {
    icon: Sparkles,
    title: "Demonstracao indisponivel",
    subtitle: "A execucao deve seguir as instrucoes e os ajustes definidos pelo profissional.",
  },
  loading: {
    icon: Loader2,
    title: "Carregando demonstracao",
    subtitle: "",
  },
};

export function Exercise3DFallback({
  reason,
  posterUrl,
  previewUrl,
  instructions,
  alt,
  className,
}: Props) {
  const { icon: Icon, title, subtitle } = MESSAGES[reason];
  const isLoading = reason === "loading";
  posterUrl = isHumanReferenceAsset(posterUrl) ? null : posterUrl;
  previewUrl = isHumanReferenceAsset(previewUrl) ? null : previewUrl;
  const previewIsVideo = isVideoAsset(previewUrl);
  const primaryStillUrl = posterUrl ?? (previewIsVideo ? null : previewUrl);
  const hasTwoFrames = !!posterUrl && !!previewUrl && !previewIsVideo && posterUrl !== previewUrl;
  const fallbackInstructions = (instructions ?? []).filter(Boolean).slice(0, 3);

  const [frame, setFrame] = useState<0 | 1>(0);
  useEffect(() => {
    if (!hasTwoFrames) return;
    const id = setInterval(() => setFrame((f) => (f === 0 ? 1 : 0)), 900);
    return () => clearInterval(id);
  }, [hasTwoFrames]);

  if (previewIsVideo && previewUrl) {
    return (
      <div
        className={
          className ??
          "w-full aspect-square bg-app-bg border border-[var(--color-border)] rounded-card overflow-hidden relative"
        }
      >
        {posterUrl ? (
          <Image
            src={posterUrl}
            alt=""
            aria-hidden="true"
            fill
            unoptimized
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover"
          />
        ) : null}
        <video
          src={previewUrl}
          poster={posterUrl ?? undefined}
          autoPlay
          muted
          loop
          playsInline
          aria-label={alt}
          className="absolute inset-0 w-full h-full object-cover"
        />
      </div>
    );
  }

  if (hasTwoFrames) {
    return (
      <div
        className={
          className ??
          "w-full aspect-square bg-app-bg border border-[var(--color-border)] rounded-card overflow-hidden relative"
        }
      >
        <Image
          src={posterUrl!}
          alt={`${alt} - posicao inicial`}
          fill
          unoptimized
          sizes="(max-width: 768px) 100vw, 50vw"
          className="object-cover transition-opacity duration-300"
          style={{ opacity: frame === 0 ? 1 : 0 }}
        />
        <Image
          src={previewUrl!}
          alt={`${alt} - posicao final`}
          fill
          unoptimized
          sizes="(max-width: 768px) 100vw, 50vw"
          className="object-cover transition-opacity duration-300"
          style={{ opacity: frame === 1 ? 1 : 0 }}
        />
      </div>
    );
  }

  if (primaryStillUrl) {
    return (
      <div
        className={
          className ??
          "w-full aspect-square bg-app-bg border border-[var(--color-border)] rounded-card overflow-hidden relative"
        }
      >
        <Image
          src={primaryStillUrl}
          alt={alt}
          fill
          unoptimized
          sizes="(max-width: 768px) 100vw, 50vw"
          className="object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={
        className ??
        "w-full aspect-square bg-app-bg border border-[var(--color-border)] rounded-card overflow-hidden relative flex flex-col items-center justify-center text-center p-6"
      }
    >
      <div className="relative z-10 flex flex-col items-center gap-3 max-w-xs">
        <div className="w-12 h-12 rounded-full bg-surface border border-[var(--color-border)] flex items-center justify-center">
          <Icon
            size={20}
            aria-hidden="true"
            className={isLoading ? "text-text-muted animate-spin" : "text-brand-primary"}
          />
        </div>
        <p className="text-sm font-medium text-text-primary">{title}</p>
        {subtitle ? <p className="text-xs text-text-muted leading-relaxed">{subtitle}</p> : null}
        {!posterUrl && fallbackInstructions.length > 0 ? (
          <ol className="mt-1 space-y-1 text-left text-xs text-text-muted leading-relaxed">
            {fallbackInstructions.map((step, index) => (
              <li key={`${index}-${step}`} className="flex gap-2">
                <span className="text-text-faint">{index + 1}.</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        ) : null}
      </div>
    </div>
  );
}
