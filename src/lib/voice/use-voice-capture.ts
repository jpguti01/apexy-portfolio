"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type VoiceState = "idle" | "requesting_permission" | "recording" | "processing" | "done" | "error";

interface UseVoiceCaptureOptions {
  /** Mínimo de segundos de gravação. Áudios menores são rejeitados (geralmente toque acidental). */
  minDurationSec?: number;
  /** Máximo de segundos. Auto-stop ao bater. */
  maxDurationSec?: number;
  /** Callback ao terminar a gravação com sucesso. Recebe o blob WebM. */
  onComplete?: (blob: Blob, durationSec: number) => void | Promise<void>;
  /** Callback de erro (sem mic, permissão negada, áudio muito curto, etc). */
  onError?: (message: string) => void;
}

export interface UseVoiceCaptureResult {
  state: VoiceState;
  durationSec: number;
  /** Nível médio do mic (0..1) atualizado em tempo real durante recording. */
  audioLevel: number;
  /** Histórico recente de níveis (0..1) pra waveform — últimos N samples. */
  levelHistory: number[];
  /** Inicia a gravação. Pede permissão do mic se necessário. */
  start: () => Promise<void>;
  /** Para a gravação e dispara onComplete. */
  stop: () => void;
  /** Cancela sem disparar onComplete. */
  cancel: () => void;
}

const LEVEL_HISTORY_SIZE = 32;

export function useVoiceCapture(opts: UseVoiceCaptureOptions = {}): UseVoiceCaptureResult {
  const minDuration = opts.minDurationSec ?? 1;
  const maxDuration = opts.maxDurationSec ?? 60;

  const [state, setState] = useState<VoiceState>("idle");
  const [durationSec, setDurationSec] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const [levelHistory, setLevelHistory] = useState<number[]>([]);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startTimeRef = useRef<number>(0);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const cancelledRef = useRef(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);

  const cleanup = useCallback(() => {
    if (tickRef.current) {
      clearInterval(tickRef.current);
      tickRef.current = null;
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
    const rec = recorderRef.current;
    if (rec) {
      rec.stream.getTracks().forEach((t) => t.stop());
    }
    recorderRef.current = null;
    chunksRef.current = [];
    setAudioLevel(0);
    setLevelHistory([]);
  }, []);

  // Cleanup on unmount
  useEffect(() => () => cleanup(), [cleanup]);

  const start = useCallback(async () => {
    if (state === "recording" || state === "requesting_permission") return;

    setState("requesting_permission");
    setDurationSec(0);
    cancelledRef.current = false;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";

      const recorder = new MediaRecorder(stream, { mimeType });
      recorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        const elapsed = (Date.now() - startTimeRef.current) / 1000;
        const wasCancelled = cancelledRef.current;
        cleanup();

        if (wasCancelled) {
          setState("idle");
          setDurationSec(0);
          return;
        }

        if (elapsed < minDuration) {
          setState("error");
          opts.onError?.(`Áudio muito curto (${elapsed.toFixed(1)}s). Segure pelo menos ${minDuration}s.`);
          setTimeout(() => setState("idle"), 2000);
          return;
        }

        const blob = new Blob(chunksRef.current, { type: mimeType });
        setState("processing");
        try {
          await opts.onComplete?.(blob, elapsed);
          setState("done");
          setTimeout(() => setState("idle"), 1200);
        } catch (err) {
          setState("error");
          opts.onError?.(err instanceof Error ? err.message : "Erro ao processar áudio");
          setTimeout(() => setState("idle"), 2500);
        }
      };

      // Web Audio analyser pra waveform real-time
      try {
        const Ctx: typeof AudioContext =
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext ?? window.AudioContext;
        const audioCtx = new Ctx();
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.5;
        source.connect(analyser);
        audioCtxRef.current = audioCtx;
        analyserRef.current = analyser;

        const buf = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          if (!analyserRef.current) return;
          analyserRef.current.getByteFrequencyData(buf);
          // RMS-ish média normalizada 0..1
          let sum = 0;
          for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
          const rms = Math.sqrt(sum / buf.length) / 255;
          const lvl = Math.min(1, rms * 1.8);
          setAudioLevel(lvl);
          setLevelHistory((prev) => {
            const next = prev.length >= LEVEL_HISTORY_SIZE ? prev.slice(1) : prev.slice();
            next.push(lvl);
            return next;
          });
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      } catch {
        // Sem analyser não quebra — só fica sem waveform
      }

      recorder.start();
      startTimeRef.current = Date.now();
      setState("recording");

      tickRef.current = setInterval(() => {
        const elapsed = (Date.now() - startTimeRef.current) / 1000;
        setDurationSec(elapsed);
        if (elapsed >= maxDuration) {
          recorder.stop();
        }
      }, 100);
    } catch (err) {
      setState("error");
      const msg = err instanceof Error ? err.message : String(err);
      const friendly = /denied|notallowed/i.test(msg)
        ? "Permissão de microfone negada. Habilite nas configurações do navegador."
        : /notfound|notreadable/i.test(msg)
        ? "Nenhum microfone encontrado."
        : msg;
      opts.onError?.(friendly);
      setTimeout(() => setState("idle"), 2500);
    }
  }, [state, minDuration, maxDuration, opts, cleanup]);

  const stop = useCallback(() => {
    if (state !== "recording") return;
    recorderRef.current?.stop();
  }, [state]);

  const cancel = useCallback(() => {
    if (state !== "recording") return;
    cancelledRef.current = true;
    recorderRef.current?.stop();
  }, [state]);

  return { state, durationSec, audioLevel, levelHistory, start, stop, cancel };
}
