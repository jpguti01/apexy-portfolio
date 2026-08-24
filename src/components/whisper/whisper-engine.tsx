"use client";

// Apex Whisper v1 — engine de reprodução. Recebe SessionState do session-executor,
// usa useWhisperEngine pra detectar transições, useWhisperQueue pra gerenciar
// fila, e este componente faz o fetch+playback.
//
// Fluxo por utterance:
//  1. Engine enfileira → status = "generating"
//  2. WhisperEngine detecta current.status === "generating" e current.text === undefined
//     → POST /api/whisper/utterance com context + persona_slug
//  3. Resposta vem com { text, audio_base64, log_id, mock }
//     → updateCurrent({ status: "playing", text, audio_url: dataUrl, log_id })
//  4. Se audio_base64: <audio> reproduz. Se mock (sem ElevenLabs): SpeechSynthesis.
//  5. onended → markCurrentDone() + POST /api/whisper/log { event: "played" }
//  6. Queue avança automaticamente, ciclo recomeça.

import { useEffect, useRef } from "react";
import type { SessionState } from "@/lib/workout-execution/types";
import type {
  PersonaSlug,
  WhisperUtterance,
  WorkoutPR,
} from "@/lib/whisper/types";
import { useWhisperEngine } from "@/lib/whisper/use-whisper-engine";
import {
  useWhisperQueue,
  type UseWhisperQueueResult,
} from "@/lib/whisper/use-whisper-queue";
import { pickVoiceForPersona } from "@/lib/whisper/voice-picker";

export interface WhisperEngineProps {
  state: SessionState;
  enabled: boolean;
  persona_slug: PersonaSlug;
  recent_prs?: WorkoutPR[];
  workout_completion_id?: string | null;
}

interface UtteranceServerResponse {
  text: string;
  audio_base64: string | null;
  voice_id: string;
  generated_ms: number;
  log_id: string | null;
  mock: boolean;
  use_web_speech_fallback?: boolean;
  tts_error?: string;
}

export function WhisperEngine(props: WhisperEngineProps) {
  const queue = useWhisperQueue();
  useWhisperEngine({
    state: props.state,
    recentPRs: props.recent_prs ?? [],
    persona_slug: props.persona_slug,
    enabled: props.enabled,
    queue,
  });

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const processedIdsRef = useRef<Set<string>>(new Set());
  const abortRef = useRef<AbortController | null>(null);
  const enabledRef = useRef(props.enabled);

  // Cleanup global: cancela qualquer playback ao desmontar OU ao desligar.
  useEffect(() => {
    const stopPlayback = () => {
      abortRef.current?.abort();
      stopAllAudio(audioRef.current);
    };
    enabledRef.current = props.enabled;
    if (!props.enabled) {
      stopPlayback();
    }
    return stopPlayback;
  }, [props.enabled]);

  // Processa utterance current quando aparece nova
  const current = queue.current;
  useEffect(() => {
    if (!current || !enabledRef.current) return;
    if (processedIdsRef.current.has(current.id)) return;

    processedIdsRef.current.add(current.id);

    // Status "generating": precisa fetch + playback
    if (current.status === "generating") {
      void processUtterance({
        utterance: current,
        persona_slug: props.persona_slug,
        recent_prs: props.recent_prs ?? [],
        workout_completion_id: props.workout_completion_id ?? null,
        queue,
        audioRef,
        abortRef,
        enabledRef,
      });
    }
  }, [current, props.persona_slug, props.recent_prs, props.workout_completion_id, queue]);

  return (
    <>
      {/* Audio element fixo mas escondido. ref usado pra play()/pause(). */}
      <audio ref={audioRef} className="hidden" aria-hidden="true" />
    </>
  );
}

function stopAllAudio(audio: HTMLAudioElement | null) {
  if (audio) {
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

async function processUtterance(args: {
  utterance: WhisperUtterance;
  persona_slug: PersonaSlug;
  recent_prs: WorkoutPR[];
  workout_completion_id: string | null;
  queue: UseWhisperQueueResult;
  audioRef: React.RefObject<HTMLAudioElement | null>;
  abortRef: React.RefObject<AbortController | null>;
  enabledRef: React.RefObject<boolean>;
}): Promise<void> {
  const {
    utterance,
    persona_slug,
    recent_prs,
    workout_completion_id,
    queue,
    audioRef,
    abortRef,
    enabledRef,
  } = args;

  // Aborta fetch anterior, se houver
  abortRef.current?.abort();
  const controller = new AbortController();
  abortRef.current = controller;

  let resp: UtteranceServerResponse;
  try {
    const r = await fetch("/api/whisper/utterance", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        context: utterance.context,
        persona_slug,
        recent_prs,
        workout_completion_id,
      }),
      signal: controller.signal,
    });
    if (!r.ok) {
      const errBody = await r.json().catch(() => ({}));
      throw new Error(errBody.error ?? `http_${r.status}`);
    }
    resp = (await r.json()) as UtteranceServerResponse;
  } catch (err) {
    if ((err as Error).name === "AbortError") return;
    const msg = err instanceof Error ? err.message : String(err);
    queue.markCurrentError(msg);
    return;
  }

  if (!enabledRef.current) return; // Foi desligado durante fetch

  // Atualiza queue com text + log_id, marca como playing
  queue.updateCurrent({
    text: resp.text,
    log_id: resp.log_id ?? undefined,
    audio_url: resp.audio_base64
      ? `data:audio/mp3;base64,${resp.audio_base64}`
      : undefined,
    status: "playing",
    generated_ms: resp.generated_ms,
  });

  const onFinish = (event: "played" | "error", errorMsg?: string) => {
    if (event === "played") {
      queue.markCurrentDone();
    } else {
      queue.markCurrentError(errorMsg ?? "playback_error");
    }
    // Log fire-and-forget
    if (resp.log_id) {
      void fetch("/api/whisper/log", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          log_id: resp.log_id,
          event,
          error_message: errorMsg,
        }),
      }).catch(() => {
        // Best-effort; não interrompe.
      });
    }
  };

  // Caminho A: áudio real do ElevenLabs
  if (resp.audio_base64 && !resp.use_web_speech_fallback) {
    const audio = audioRef.current;
    if (!audio) {
      onFinish("error", "no_audio_element");
      return;
    }
    audio.src = `data:audio/mp3;base64,${resp.audio_base64}`;
    audio.onended = () => onFinish("played");
    audio.onerror = () => onFinish("error", "html_audio_error");
    try {
      await audio.play();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      onFinish("error", msg);
    }
    return;
  }

  // Caminho B: fallback Web Speech API (mock OU TTS error)
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    onFinish("error", "speechsynthesis_unavailable");
    return;
  }

  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(resp.text);
  utter.lang = "pt-BR";
  utter.rate = 1.05;
  utter.volume = 0.9;
  utter.pitch = 1.0;
  // Pick por gênero/identidade da persona ativa (evita Carolina soar masculina, etc)
  const voice = pickVoiceForPersona(persona_slug);
  if (voice) utter.voice = voice;
  utter.onend = () => onFinish("played");
  utter.onerror = () => onFinish("error", "speechsynthesis_error");
  window.speechSynthesis.speak(utter);
}
