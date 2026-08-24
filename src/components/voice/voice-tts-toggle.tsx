"use client";

// Toggle pra leitura automática de respostas via Voice Mode (Web Speech TTS).
// Antes ficava como botão pequeno acima do VoiceFab — moved aqui pra reduzir
// poluição visual no FAB cluster. Persistido em localStorage (mesma função
// usada pelo voice-fab.tsx via speak()).

import { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { isTtsEnabled, setTtsEnabled, stopSpeaking } from "@/lib/voice/tts";

export function VoiceTtsToggle() {
  const [mounted, setMounted] = useState(false);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    setMounted(true);
    setEnabled(isTtsEnabled());
  }, []);

  function handleToggle() {
    const next = !enabled;
    setTtsEnabled(next);
    setEnabled(next);
    if (!next) stopSpeaking();
  }

  if (!mounted) return null;

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-pressed={enabled}
      aria-label={enabled ? "Desligar leitura por voz" : "Ligar leitura por voz"}
      className="w-full flex items-center justify-between gap-4 rounded-2xl border border-[var(--color-border)] bg-[var(--material-card)] px-4 py-3 hover:border-[var(--color-border-mid)] transition"
    >
      <div className="flex items-center gap-3 min-w-0">
        <span
          className="inline-flex h-9 w-9 items-center justify-center rounded-full flex-shrink-0"
          style={{
            background: enabled ? "rgba(var(--color-primary-rgb), 0.15)" : "rgba(255,255,255,0.04)",
            color: enabled ? "var(--color-primary)" : "var(--color-muted)",
          }}
        >
          {enabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </span>
        <div className="min-w-0 text-left">
          <div className="text-sm font-medium text-[var(--color-text)]">
            Leitura automática
          </div>
          <div className="text-xs text-[var(--color-muted)]">
            Apex narra resposta em voz alta depois que você fala (Voice Mode)
          </div>
        </div>
      </div>

      {/* Switch visual */}
      <span
        className="relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer items-center rounded-full transition-colors"
        style={{
          background: enabled ? "var(--color-primary)" : "rgba(255,255,255,0.1)",
        }}
        aria-hidden="true"
      >
        <span
          className="inline-block h-4 w-4 transform rounded-full bg-[var(--color-bg,#1a1a1f)] transition-transform"
          style={{
            transform: enabled ? "translateX(24px)" : "translateX(4px)",
          }}
        />
      </span>
    </button>
  );
}
