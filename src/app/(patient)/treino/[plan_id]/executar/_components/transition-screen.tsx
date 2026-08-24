"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { ExerciseThumb } from "@/components/exercises/exercise-thumb";
import type { ExerciseInPlan } from "@/lib/workout-execution/types";

interface Props {
  previousName: string;
  setsCompleted: number;
  next: ExerciseInPlan;
  onSkip: () => void;
}

const DURATION_SECONDS = 5;

export function TransitionScreen({ previousName, setsCompleted, next, onSkip }: Props) {
  const [secondsLeft, setSecondsLeft] = useState(DURATION_SECONDS);

  useEffect(() => {
    const start = Date.now();
    const id = setInterval(() => {
      const elapsed = (Date.now() - start) / 1000;
      const left = Math.max(0, Math.ceil(DURATION_SECONDS - elapsed));
      setSecondsLeft(left);
    }, 100);
    return () => clearInterval(id);
  }, []);

  // Prefetch GLB do próximo
  useEffect(() => {
    if (!next.model_url) return;
    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "fetch";
    link.crossOrigin = "anonymous";
    link.href = next.model_url;
    document.head.appendChild(link);
    return () => { try { document.head.removeChild(link); } catch {} };
  }, [next.model_url]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="fixed inset-0 z-40 flex flex-col items-center justify-between px-6 py-12"
      style={{ background: "#1a1a1f" }}
      role="status"
      aria-live="polite"
    >
      <div className="text-center mt-8">
        <p className="text-xs uppercase tracking-wider text-text-muted inline-flex items-center gap-1.5">
          <Check className="size-3.5 text-brand-primary" />
          {setsCompleted} séries concluídas
        </p>
        <p className="text-sm text-text-primary mt-1">{previousName}</p>
      </div>

      <div className="flex flex-col items-center gap-6">
        <p className="text-sm text-text-muted">Prepare-se para</p>
        <span
          className="font-syne tabular-nums text-[#d4f56a]"
          style={{ fontSize: "96px", lineHeight: 1, fontWeight: 700 }}
          aria-label={`${secondsLeft} segundos`}
        >
          {secondsLeft}
        </span>
        <div className="bg-surface border border-[var(--color-border)] rounded-card p-4 flex items-center gap-3 max-w-xs w-full">
          <ExerciseThumb
            src={next.image_start_url ?? next.thumbnail_url}
            previewSrc={next.preview_url ?? next.image_end_url}
            name={next.name}
            muscleGroup={next.muscle_group}
            equipment={next.equipment}
            size={56}
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-text-primary truncate">{next.name}</p>
            <p className="text-[10px] text-text-muted">
              {next.default_sets} séries · {next.default_reps ?? "—"} reps · {next.default_rest_seconds}s rest
            </p>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onSkip}
        className="text-xs text-text-muted underline-offset-4 hover:underline"
      >
        Pular preparação
      </button>
    </motion.div>
  );
}
