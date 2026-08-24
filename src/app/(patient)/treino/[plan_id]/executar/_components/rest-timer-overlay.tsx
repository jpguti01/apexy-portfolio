"use client";

import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface Props {
  active: boolean;
  secondsLeft: number;
  totalSeconds: number;
  onSkip: () => void;
  onExtend15: () => void;
  onZero: () => void;
}

const RADIUS = 90;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function RestTimerOverlay({ active, secondsLeft, totalSeconds, onSkip, onExtend15, onZero }: Props) {
  const prevSecondsRef = useRef(secondsLeft);
  const liveRef = useRef<HTMLDivElement>(null);

  // Beep + haptic ao zerar
  useEffect(() => {
    if (active && prevSecondsRef.current > 0 && secondsLeft === 0) {
      try {
        const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new Ctx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = "sine";
        osc.frequency.value = 800;
        gain.gain.value = 0.1;
        osc.start();
        osc.stop(ctx.currentTime + 0.2);
      } catch {}
      try { navigator.vibrate?.([200, 100, 200]); } catch {}
      onZero();
    }
    prevSecondsRef.current = secondsLeft;
  }, [secondsLeft, active, onZero]);

  // Live region updates apenas em marcos (30, 10, 3)
  useEffect(() => {
    if (!active || !liveRef.current) return;
    if (secondsLeft === 30 || secondsLeft === 10 || secondsLeft === 3) {
      liveRef.current.textContent = `${secondsLeft} segundos restantes de descanso`;
    }
  }, [secondsLeft, active]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const label = `${mins}:${String(secs).padStart(2, "0")}`;
  const ratio = totalSeconds > 0 ? secondsLeft / totalSeconds : 0;
  const offset = CIRCUMFERENCE * (1 - ratio);

  return (
    <AnimatePresence>
      {active && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center px-6"
          role="timer"
        >
          <div className="absolute inset-0 bg-black/60 backdrop-blur-md" />
          <motion.div
            initial={{ scale: 0.95 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0.95 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative flex flex-col items-center gap-6"
          >
            <p className="text-sm uppercase tracking-wider text-text-muted">Descanso</p>
            <div className="relative w-[220px] h-[220px]">
              <svg width="220" height="220" viewBox="0 0 220 220" aria-hidden="true">
                <circle cx="110" cy="110" r={RADIUS} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="6" />
                <circle
                  cx="110" cy="110" r={RADIUS} fill="none" stroke="#d4f56a" strokeWidth="6"
                  strokeDasharray={CIRCUMFERENCE} strokeDashoffset={offset} strokeLinecap="round"
                  transform="rotate(-90 110 110)"
                  style={{ filter: "drop-shadow(0 0 12px rgba(212,245,106,0.5))", transition: "stroke-dashoffset 200ms linear" }}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span
                  className="font-syne tabular-nums text-[#d4f56a]"
                  style={{ fontSize: "72px", lineHeight: 1, fontWeight: 600 }}
                >
                  {label}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onExtend15}
                className="px-5 py-2.5 rounded-full border border-[var(--color-border)] text-sm text-text-primary hover:bg-white/5"
                aria-label="Adicionar 15 segundos"
              >
                +15s
              </button>
              <button
                type="button"
                onClick={onSkip}
                className="px-5 py-2.5 rounded-full border border-[var(--color-border)] text-sm text-text-primary hover:bg-white/5"
                aria-label="Pular descanso"
              >
                Pular
              </button>
            </div>
          </motion.div>
          <div ref={liveRef} className="sr-only" aria-live="polite" />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
