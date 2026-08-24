"use client";

// Apex Whisper v1 — botão de liga/desliga rápido no header da tela
// de execução de treino. Persiste preferência via server action.

import { useState, useTransition } from "react";
import { Volume2, VolumeX, Loader2 } from "lucide-react";
import { toggleWhisperEnabled } from "@/app/(patient)/conta/preferencias/_actions";

export interface WhisperToggleButtonProps {
  initialEnabled: boolean;
  className?: string;
}

export function WhisperToggleButton({
  initialEnabled,
  className,
}: WhisperToggleButtonProps) {
  const [enabled, setEnabled] = useState(initialEnabled);
  const [pending, startTransition] = useTransition();
  const [err, setErr] = useState<string | null>(null);

  function onClick() {
    const next = !enabled;
    // Otimista: muda local agora, reverte se falhar
    setEnabled(next);
    setErr(null);
    startTransition(async () => {
      const res = await toggleWhisperEnabled(next);
      if (!res.ok) {
        setEnabled(!next);
        setErr(res.error);
      }
    });
  }

  const label = enabled ? "Coach por voz: ligado" : "Coach por voz: desligado";

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      aria-pressed={enabled}
      aria-label={label}
      title={err ?? label}
      className={
        className ??
        "inline-flex items-center justify-center h-9 w-9 rounded-full border border-[var(--color-border)] bg-[var(--material-card)] text-[var(--color-text)] hover:bg-[var(--color-surface-hover,rgba(255,255,255,0.04))] transition disabled:opacity-50"
      }
    >
      {pending ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : enabled ? (
        <Volume2 className="h-4 w-4 text-brand-primary" />
      ) : (
        <VolumeX className="h-4 w-4 text-[var(--color-muted)]" />
      )}
    </button>
  );
}
