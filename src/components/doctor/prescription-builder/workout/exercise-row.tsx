"use client";

import { ChevronDown, ChevronUp, Copy, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Exercise } from "./types";
import { useState, useEffect } from "react";
import { Repeat } from "lucide-react";
import { ExerciseSubstituteModal, type Substitute } from "@/components/exercises/exercise-substitute-modal";
import { ExerciseProgressionArrows } from "@/components/exercises/exercise-progression-arrows";
import { createClient } from "@/lib/supabase/client";

interface Props {
  exercise: Exercise;
  onChange: (e: Exercise) => void;
  onDelete: () => void;
  onDuplicate: () => void;
  smartBuilderEnabled?: boolean;
  /** Called when user picks a substitute/regression/progression — parent replaces this exercise's library_id and resets fields */
  onSwapToLibrary?: (sub: Substitute) => void;
}

const FIELDS = [
  { key: "sets", label: "Séries", type: "number" },
  { key: "reps", label: "Reps", type: "text" },
  { key: "rest_seconds", label: "Descanso (s)", type: "number" },
  { key: "weight_kg", label: "Peso (kg)", type: "number" },
] as const;

export function ExerciseRow({ exercise, onChange, onDelete, onDuplicate, smartBuilderEnabled = false, onSwapToLibrary }: Props) {
  const set = <K extends keyof Exercise>(k: K, v: Exercise[K]) => onChange({ ...exercise, [k]: v });

  const [substituteOpen, setSubstituteOpen] = useState(false);
  const [regressionId, setRegressionId] = useState<string | null>(null);
  const [progressionId, setProgressionId] = useState<string | null>(null);

  useEffect(() => {
    if (!smartBuilderEnabled || !exercise.library_id) {
      setRegressionId(null);
      setProgressionId(null);
      return;
    }
    const supabase = createClient();
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("exercise_library")
        .select("regression_of, progression_to")
        .eq("id", exercise.library_id!)
        .maybeSingle();
      if (cancelled) return;
      setRegressionId(data?.regression_of ?? null);
      setProgressionId(data?.progression_to ?? null);
    })();
    return () => { cancelled = true; };
  }, [exercise.library_id, smartBuilderEnabled]);

  async function swapToLibraryId(targetId: string) {
    if (!onSwapToLibrary) return;
    const supabase = createClient();
    const { data } = await supabase
      .from("exercise_library")
      .select("id, name, muscle_group, equipment, movement_pattern, mechanic, primary_muscles, secondary_muscles, required_tier, default_sets, default_reps, default_rest_seconds, preview_url, thumbnail_url, image_start_url, image_end_url, media_source, media_review_status")
      .eq("id", targetId)
      .maybeSingle();
    if (data) onSwapToLibrary(data as Substitute);
  }

  return (
    <div className="border-b border-white/[0.03] last:border-b-0">
      <div className="grid grid-cols-[1fr_auto] gap-2 px-3 py-2.5 items-center">
        <input
          type="text"
          value={exercise.name}
          onChange={(e) => set("name", e.target.value)}
          placeholder="Nome do exercício"
          className="bg-transparent text-sm text-text-primary placeholder:text-text-muted/50 outline-none min-w-0"
        />
        <div className="flex items-center gap-0.5">
          {smartBuilderEnabled && exercise.library_id && (
            <>
              <button
                type="button"
                onClick={() => setSubstituteOpen(true)}
                title="Sugerir substituto"
                aria-label="Sugerir substituto"
                className="w-6 h-6 flex items-center justify-center rounded text-text-muted hover:text-brand-primary hover:bg-[var(--material-control)]"
              >
                <Repeat size={11} aria-hidden="true" />
              </button>
              <ExerciseProgressionArrows
                hasRegression={regressionId !== null}
                hasProgression={progressionId !== null}
                onRegress={() => { if (regressionId) void swapToLibraryId(regressionId); }}
                onProgress={() => { if (progressionId) void swapToLibraryId(progressionId); }}
              />
            </>
          )}
          <button
            type="button"
            onClick={() => set("expanded", !exercise.expanded)}
            className={cn(
              "w-6 h-6 flex items-center justify-center rounded text-text-muted hover:text-text-primary hover:bg-[var(--material-control)]",
              exercise.expanded && "text-[#A855F7]"
            )}
            aria-label="Toggle detalhes"
          >
            {exercise.expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>
          <button type="button" onClick={onDuplicate} title="Duplicar" className="w-6 h-6 flex items-center justify-center rounded text-text-muted hover:text-text-primary hover:bg-[var(--material-control)]">
            <Copy size={11} />
          </button>
          <button type="button" onClick={onDelete} title="Remover" className="w-6 h-6 flex items-center justify-center rounded text-text-muted hover:text-danger">
            <Trash2 size={12} />
          </button>
        </div>
      </div>

      {!exercise.expanded ? (
        <div className="px-3 pb-2 text-[11px] text-text-muted">
          {exercise.sets || "—"} séries × {exercise.reps || "—"} reps · descanso {exercise.rest_seconds || "—"}s
          {exercise.weight_kg && ` · ${exercise.weight_kg}kg`}
        </div>
      ) : (
        <div className="px-3 pb-3 grid grid-cols-2 md:grid-cols-4 gap-2 bg-[var(--material-card)] rounded mx-3 mb-3">
          {FIELDS.map((m) => (
            <div key={m.key} className="p-2">
              <label className="text-[9px] uppercase tracking-wider text-text-muted block mb-0.5">{m.label}</label>
              <input
                type={m.type}
                value={exercise[m.key]}
                onChange={(e) => set(m.key, e.target.value)}
                className={cn(
                  "w-full bg-background border border-[var(--color-border)] rounded px-2 py-1 text-xs text-text-primary text-right focus:outline-none",
                  m.type === "number" && "num-no-spin"
                )}
              />
            </div>
          ))}
          <div className="p-2 col-span-2 md:col-span-4">
            <label className="text-[9px] uppercase tracking-wider text-text-muted block mb-0.5">Observações</label>
            <input
              type="text"
              value={exercise.notes}
              onChange={(e) => set("notes", e.target.value)}
              placeholder="Cadência, dica de execução…"
              className="w-full bg-background border border-[var(--color-border)] rounded px-2 py-1 text-xs text-text-primary focus:outline-none"
            />
          </div>
        </div>
      )}

      {substituteOpen && (
        <ExerciseSubstituteModal
          open={substituteOpen}
          onClose={() => setSubstituteOpen(false)}
          sourceLibraryId={exercise.library_id}
          sourceName={exercise.name}
          onPick={(sub) => { if (onSwapToLibrary) onSwapToLibrary(sub); }}
        />
      )}
    </div>
  );
}
