"use client";

// Apex Whisper v1 — PersonaPicker editorial premium.
//
// 5 cards de persona com chromatic accent próprio, animated waveform durante
// playback, e fallback de áudio em 2 tiers:
//   1. MP3 pré-renderizado em /whisper/samples/<slug>.mp3 (vozes Azure Neural,
//      diferentes entre si). Carrega via <audio>.
//   2. Web Speech API com prosody params específicos da persona — quando MP3
//      não existe (404), usa voz default pt-BR mas variando rate/pitch/volume
//      pra dar diferenciação audível mesmo na mesma voz subjacente.

import { useEffect, useRef, useState, useTransition } from "react";
import { Check, Loader2, AlertCircle, Pause, Play } from "lucide-react";
import { listPersonas, sampleUrl } from "@/lib/whisper/personas";
import type { PersonaWithVisuals } from "@/lib/whisper/personas";
import type { PersonaSlug } from "@/lib/whisper/types";
import { pickVoiceForPersona } from "@/lib/whisper/voice-picker";
import { setWhisperPersona } from "@/app/(patient)/conta/preferencias/_actions";

// ─── Chromatic palette (estática, não usa data-accent global) ────────────
const ACCENT_HEX: Record<PersonaWithVisuals["accent"], string> = {
  lime: "#d4f56a",
  orange: "#ff8a4c",
  purple: "#b09aff",
  red: "#ff6b6b",
};

const ACCENT_RGB: Record<PersonaWithVisuals["accent"], string> = {
  lime: "212, 245, 106",
  orange: "255, 138, 76",
  purple: "176, 154, 255",
  red: "255, 107, 107",
};

export interface PersonaPickerProps {
  initialSlug: PersonaSlug;
  initialEnabled: boolean;
}

export function PersonaPicker({ initialSlug, initialEnabled }: PersonaPickerProps) {
  const [selected, setSelected] = useState<PersonaSlug>(initialSlug);
  const [pending, startTransition] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const [playingSlug, setPlayingSlug] = useState<PersonaSlug | null>(null);
  const [premiumSamples, setPremiumSamples] = useState<Set<PersonaSlug>>(new Set());
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // HEAD checks dos MP3s pra mostrar badge "premium" só nos disponíveis
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const available = new Set<PersonaSlug>();
      for (const p of listPersonas()) {
        try {
          const r = await fetch(sampleUrl(p.slug), { method: "HEAD" });
          if (r.ok && !cancelled) available.add(p.slug);
        } catch {
          // ignora — vai cair pra Web Speech
        }
      }
      if (!cancelled) setPremiumSamples(available);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  function onSelect(slug: PersonaSlug) {
    if (slug === selected || pending) return;
    const prev = selected;
    setSelected(slug);
    setErr(null);
    startTransition(async () => {
      const res = await setWhisperPersona(slug);
      if (!res.ok) {
        setSelected(prev);
        setErr(res.error);
      }
    });
  }

  function stopPlaying() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setPlayingSlug(null);
  }

  async function onSample(p: PersonaWithVisuals) {
    if (playingSlug === p.slug) {
      stopPlaying();
      return;
    }
    stopPlaying();

    // Caminho A: MP3 pré-renderizado (Azure Neural — diferenciação real)
    if (premiumSamples.has(p.slug)) {
      const audio = audioRef.current ?? new Audio();
      audioRef.current = audio;
      audio.src = sampleUrl(p.slug);
      audio.onended = () => setPlayingSlug(null);
      audio.onerror = () => {
        setPlayingSlug(null);
        // Fallback pra Web Speech se MP3 falhar em runtime
        speakWithProsody(p);
      };
      try {
        setPlayingSlug(p.slug);
        await audio.play();
      } catch {
        setPlayingSlug(null);
      }
      return;
    }

    // Caminho B: Web Speech com prosody específico da persona
    speakWithProsody(p);
  }

  function speakWithProsody(p: PersonaWithVisuals) {
    if (typeof window === "undefined") return;
    if (!("speechSynthesis" in window)) {
      setErr("Seu navegador não suporta áudio nativo. Habilite ElevenLabs no servidor pra áudio premium.");
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(p.sample_text);
    utter.lang = "pt-BR";
    utter.rate = p.prosody.rate;
    utter.pitch = p.prosody.pitch;
    utter.volume = p.prosody.volume;
    // Pick por gênero/identidade — evita Carolina/Júlia caírem em voz masculina
    const voice = pickVoiceForPersona(p.slug);
    if (voice) utter.voice = voice;
    utter.onstart = () => setPlayingSlug(p.slug);
    utter.onend = () => setPlayingSlug(null);
    utter.onerror = () => setPlayingSlug(null);
    window.speechSynthesis.speak(utter);
  }

  // Cleanup ao desmontar
  useEffect(() => {
    return () => stopPlaying();
  }, []);

  const personas = listPersonas();

  return (
    <div className="space-y-5">
      <audio ref={audioRef} className="hidden" aria-hidden="true" />

      {!initialEnabled && (
        <div className="flex items-start gap-3 rounded-2xl border border-[var(--color-warn,#f59e0b)]/30 bg-[var(--color-warn,#f59e0b)]/5 p-4 text-sm text-[var(--color-text)]">
          <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0 text-[var(--color-warn,#f59e0b)]" />
          <span className="text-[var(--color-muted)]">
            Coach por voz está <strong className="text-[var(--color-text)]">desligado</strong>.
            Ligue no menu pause do treino pra ouvir a persona durante a execução.
          </span>
        </div>
      )}

      {err && (
        <div className="rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300">
          {err}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {personas.map((p) => {
          const isSelected = p.slug === selected;
          const isPlaying = playingSlug === p.slug;
          const hex = ACCENT_HEX[p.accent];
          const rgb = ACCENT_RGB[p.accent];
          const hasPremium = premiumSamples.has(p.slug);
          return (
            <div
              key={p.slug}
              className="group relative rounded-2xl border transition-all duration-300 cursor-pointer overflow-hidden"
              style={{
                borderColor: isSelected ? hex : "var(--color-border)",
                background: isSelected
                  ? `linear-gradient(135deg, rgba(${rgb}, 0.08) 0%, rgba(${rgb}, 0.02) 100%), var(--material-card)`
                  : "var(--material-card)",
                boxShadow: isSelected
                  ? `0 0 0 1px ${hex}40, 0 18px 50px -25px rgba(${rgb}, 0.5)`
                  : "none",
              }}
              onClick={() => onSelect(p.slug)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect(p.slug);
                }
              }}
              aria-pressed={isSelected}
            >
              {/* Faixa vertical chromatic na esquerda */}
              <div
                className="absolute left-0 top-0 bottom-0 w-1 transition-opacity"
                style={{
                  background: `linear-gradient(180deg, ${hex} 0%, transparent 100%)`,
                  opacity: isSelected ? 1 : 0.4,
                }}
                aria-hidden="true"
              />

              <div className="p-5 pl-6 space-y-4">
                {/* Header: nome + tagline + check */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3
                        className="font-syne text-2xl font-medium text-[var(--color-text)] leading-none"
                        style={{ letterSpacing: "-0.02em" }}
                      >
                        {p.name}
                      </h3>
                      {hasPremium && (
                        <span
                          className="text-[9px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded-full border"
                          style={{
                            borderColor: `${hex}60`,
                            color: hex,
                            background: `rgba(${rgb}, 0.08)`,
                          }}
                          title="Voz Azure Neural premium pré-renderizada"
                        >
                          neural
                        </span>
                      )}
                    </div>
                    <p
                      className="text-sm font-medium"
                      style={{ color: isSelected ? hex : "var(--color-muted)" }}
                    >
                      {p.tagline}
                    </p>
                  </div>

                  {isSelected && (
                    <div
                      className="flex h-7 w-7 items-center justify-center rounded-full flex-shrink-0"
                      style={{ background: hex, color: "#0a0a0a" }}
                    >
                      {pending ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Check className="h-3.5 w-3.5" strokeWidth={3} />
                      )}
                    </div>
                  )}
                </div>

                {/* Quote da persona */}
                <blockquote
                  className="text-[13px] leading-relaxed text-[var(--color-muted)] italic border-l-2 pl-3"
                  style={{ borderColor: `rgba(${rgb}, 0.3)` }}
                >
                  &ldquo;{p.sample_text}&rdquo;
                </blockquote>

                {/* Vibe row */}
                <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-[var(--color-faint)]">
                  {p.vibe}
                </div>

                {/* Controles: play + waveform */}
                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSample(p);
                    }}
                    aria-label={isPlaying ? `Pausar sample de ${p.name}` : `Tocar sample de ${p.name}`}
                    className="inline-flex items-center justify-center h-9 w-9 rounded-full transition-transform hover:scale-105 active:scale-95"
                    style={{
                      background: isPlaying ? hex : `rgba(${rgb}, 0.15)`,
                      color: isPlaying ? "#0a0a0a" : hex,
                    }}
                  >
                    {isPlaying ? (
                      <Pause className="h-3.5 w-3.5" strokeWidth={2.5} />
                    ) : (
                      <Play className="h-3.5 w-3.5 ml-0.5" strokeWidth={2.5} />
                    )}
                  </button>

                  <Waveform accent={hex} active={isPlaying} />

                  <span
                    className="text-[10px] font-mono uppercase tracking-wider transition-colors"
                    style={{
                      color: isPlaying ? hex : "var(--color-faint)",
                    }}
                  >
                    {isPlaying ? "tocando" : hasPremium ? "neural" : "nativo"}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-[11px] text-[var(--color-faint)] leading-relaxed max-w-2xl">
        <strong className="text-[var(--color-muted)]">Samples</strong> usam vozes
        Azure Neural pré-renderizadas (badge <span className="font-mono">neural</span>) ou síntese
        nativa do navegador (badge <span className="font-mono">nativo</span>) com prosódia
        ajustada por persona. <strong className="text-[var(--color-muted)]">Em treino real,</strong>{" "}
        áudio premium ElevenLabs Flash v2 quando configurado.
      </p>
    </div>
  );
}

// ─── Waveform animado (5 barras, CSS keyframes inline) ───────────────────
function Waveform({ accent, active }: { accent: string; active: boolean }) {
  return (
    <div className="flex items-center gap-[3px] h-6 flex-1">
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map((i) => (
        <span
          key={i}
          className="w-[2.5px] rounded-full transition-all"
          style={{
            background: active ? accent : `${accent}30`,
            height: active ? "100%" : "20%",
            animation: active
              ? `whisper-bar-${i % 4} ${0.6 + (i % 5) * 0.1}s ease-in-out infinite`
              : "none",
            animationDelay: `${i * 50}ms`,
          }}
        />
      ))}
      <style>{`
        @keyframes whisper-bar-0 { 0%, 100% { height: 30%; } 50% { height: 90%; } }
        @keyframes whisper-bar-1 { 0%, 100% { height: 60%; } 50% { height: 100%; } }
        @keyframes whisper-bar-2 { 0%, 100% { height: 20%; } 50% { height: 70%; } }
        @keyframes whisper-bar-3 { 0%, 100% { height: 80%; } 50% { height: 40%; } }
      `}</style>
    </div>
  );
}
