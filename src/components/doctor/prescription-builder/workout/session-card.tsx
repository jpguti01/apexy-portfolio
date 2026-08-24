"use client";

import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, Copy, Star, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { ExerciseSearchInput } from "./exercise-search-input";
import { ExerciseLibraryModal } from "./exercise-library-modal";
import { ExerciseRow } from "./exercise-row";
import { newExercise, uid, type Exercise } from "./types";
import { SessionVolume } from "./session-volume";
import { ExerciseVolumeHeatmap } from "@/components/exercises/exercise-volume-heatmap";
import type { MuscleVolume } from "@/lib/exercises/volume-score";
import type { Tables } from "@/types/database";
import type { Tier } from "@/lib/tiers";
import type { Substitute } from "@/components/exercises/exercise-substitute-modal";

type LibraryExercise = Tables<"exercise_library">;

export interface Session {
  _id: string;
  title: string;
  exercises: Exercise[];
  showVolume: boolean;
  showObservations: boolean;
  obs: string;
}

interface Props {
  session: Session;
  onChange: (s: Session) => void;
  onRemove: () => void;
  onDuplicate: () => void;
  onSaveAsTemplate: () => void;
  canRemove: boolean;
  mediaEnabled?: boolean;
  doctorTier?: Tier;
  smartBuilderEnabled?: boolean;
  patientContraindications?: string[];
}

export function SessionCard({ session, onChange, onRemove, onDuplicate, onSaveAsTemplate, canRemove, mediaEnabled = false, doctorTier = "master", smartBuilderEnabled = false, patientContraindications = [] }: Props) {
  const set = <K extends keyof Session>(k: K, v: Session[K]) => onChange({ ...session, [k]: v });
  const [libOpen, setLibOpen] = useState(false);
  const [heatmap, setHeatmap] = useState<Record<string, MuscleVolume>>({});

  useEffect(() => {
    if (!smartBuilderEnabled) {
      setHeatmap({});
      return;
    }
    const forApi = session.exercises
      .filter((e) => e.library_id)
      .map((e) => ({ library_id: e.library_id, sets: parseInt(e.sets) || 0 }));
    if (forApi.length === 0) {
      setHeatmap({});
      return;
    }
    let cancelled = false;
    fetch("/api/exercises/volume-heatmap", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ exercises: forApi }),
    })
      .then((r) => r.json())
      .then((d) => { if (!cancelled) setHeatmap(d.muscles ?? {}); })
      .catch(() => { if (!cancelled) setHeatmap({}); });
    return () => { cancelled = true; };
  }, [session.exercises, smartBuilderEnabled]);

  function pickLibrary(ex: LibraryExercise) {
    const e = newExercise({
      name: ex.name,
      sets: ex.default_sets != null ? String(ex.default_sets) : "3",
      reps: ex.default_reps ?? "10-12",
      rest_seconds: ex.default_rest_seconds != null ? String(ex.default_rest_seconds) : "60",
      notes: ex.notes ?? "",
      sourcedFromLibrary: true,
      library_id: ex.id,
      expanded: false,
    });
    onChange({ ...session, exercises: [...session.exercises, e] });
  }

  function pickFree(name: string) {
    const e = newExercise({ name, sourcedFromLibrary: false, expanded: true });
    onChange({ ...session, exercises: [...session.exercises, e] });
  }

  function pickMany(picks: LibraryExercise[]) {
    const news = picks.map((ex) => newExercise({
      name: ex.name,
      sets: ex.default_sets != null ? String(ex.default_sets) : "3",
      reps: ex.default_reps ?? "10-12",
      rest_seconds: ex.default_rest_seconds != null ? String(ex.default_rest_seconds) : "60",
      notes: ex.notes ?? "",
      sourcedFromLibrary: true,
      library_id: ex.id,
      expanded: false,
    }));
    onChange({ ...session, exercises: [...session.exercises, ...news] });
  }

  function updateExercise(i: number, e: Exercise) {
    set("exercises", session.exercises.map((x, idx) => (idx === i ? e : x)));
  }

  function removeExercise(i: number) {
    set("exercises", session.exercises.filter((_, idx) => idx !== i));
  }

  function duplicateExercise(i: number) {
    const original = session.exercises[i];
    const dup: Exercise = { ...original, _id: uid() };
    set("exercises", [...session.exercises.slice(0, i + 1), dup, ...session.exercises.slice(i + 1)]);
  }

  function swapExercise(rowId: string, sub: Substitute) {
    set(
      "exercises",
      session.exercises.map((e) =>
        e._id === rowId
          ? {
              ...e,
              name: sub.name,
              library_id: sub.id,
              sets: sub.default_sets != null ? String(sub.default_sets) : e.sets,
              reps: sub.default_reps ?? e.reps,
              rest_seconds: sub.default_rest_seconds != null ? String(sub.default_rest_seconds) : e.rest_seconds,
              sourcedFromLibrary: true,
            }
          : e,
      ),
    );
  }

  const hasExercises = session.exercises.length > 0;

  return (
    <div className="bg-surface rounded-card border border-[var(--color-border)] overflow-hidden">
      <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--color-border)] bg-[var(--material-card)]">
        <input
          type="text"
          value={session.title}
          onChange={(e) => set("title", e.target.value)}
          placeholder="Nome da sessão (ex: Treino A)"
          className="flex-1 bg-background border border-[var(--color-border)] rounded px-2 py-1.5 text-sm font-medium text-text-primary focus:outline-none"
        />
        {canRemove && (
          <button type="button" onClick={onRemove} aria-label="Remover sessão" className="text-text-muted hover:text-danger">
            <Trash2 size={13} />
          </button>
        )}
      </div>

      <div className="px-4 py-3 border-b border-[var(--color-hairline)]">
        <ExerciseSearchInput onPickLibrary={pickLibrary} onPickFree={pickFree} onOpenLibrary={() => setLibOpen(true)} />
      </div>

      {hasExercises && (
        <div>
          {session.exercises.map((ex, i) => (
            <ExerciseRow
              key={ex._id}
              exercise={ex}
              onChange={(updated) => updateExercise(i, updated)}
              onDelete={() => removeExercise(i)}
              onDuplicate={() => duplicateExercise(i)}
              smartBuilderEnabled={smartBuilderEnabled}
              onSwapToLibrary={(sub) => swapExercise(ex._id, sub)}
            />
          ))}
        </div>
      )}

      {smartBuilderEnabled && session.exercises.some((e) => e.library_id) && (
        <div className="px-4 py-3 border-t border-[var(--color-hairline)]">
          <ExerciseVolumeHeatmap muscles={heatmap} />
        </div>
      )}

      <div className="px-4 py-2.5 border-t border-[var(--color-hairline)] flex flex-wrap items-center gap-1.5">
        <button type="button" onClick={onDuplicate} className="text-[11px] text-text-muted hover:text-text-primary flex items-center gap-1 px-2 py-1 rounded border border-[var(--color-border)] hover:border-[var(--color-border-mid)]">
          <Copy size={11} /> Duplicar
        </button>
        <button type="button" onClick={onSaveAsTemplate} disabled={!hasExercises} className="text-[11px] text-text-muted hover:text-text-primary flex items-center gap-1 px-2 py-1 rounded border border-[var(--color-border)] hover:border-[var(--color-border-mid)] disabled:opacity-40">
          <Star size={11} /> Salvar template
        </button>
        <button type="button" onClick={() => set("showVolume", !session.showVolume)} disabled={!hasExercises} className={cn("text-[11px] flex items-center gap-1 px-2 py-1 rounded border disabled:opacity-40", session.showVolume ? "bg-[#A855F7]/10 text-[#A855F7] border-[#A855F7]/20" : "text-text-muted hover:text-text-primary border-[var(--color-border)] hover:border-[var(--color-border-mid)]")}>
          {session.showVolume ? <ChevronUp size={11} /> : <ChevronDown size={11} />} Volume
        </button>
        <button type="button" onClick={() => set("showObservations", !session.showObservations)} className={cn("text-[11px] flex items-center gap-1 px-2 py-1 rounded border", session.showObservations ? "bg-[#A855F7]/10 text-[#A855F7] border-[#A855F7]/20" : "text-text-muted hover:text-text-primary border-[var(--color-border)] hover:border-[var(--color-border-mid)]")}>
          {session.showObservations ? <ChevronUp size={11} /> : <ChevronDown size={11} />} Observações
        </button>
      </div>

      {session.showVolume && hasExercises && (
        <div className="px-4 pb-4">
          <SessionVolume exercises={session.exercises} />
        </div>
      )}

      {session.showObservations && (
        <div className="px-4 pb-3">
          <textarea
            value={session.obs}
            onChange={(e) => set("obs", e.target.value)}
            placeholder="Frequência, observações gerais…"
            rows={2}
            className="w-full bg-background border border-[var(--color-border)] rounded px-3 py-2 text-xs text-text-primary focus:outline-none resize-none placeholder-text-muted/50"
          />
        </div>
      )}

      <ExerciseLibraryModal open={libOpen} onClose={() => setLibOpen(false)} onPickMany={pickMany} mediaEnabled={mediaEnabled} doctorTier={doctorTier} patientContraindications={patientContraindications} />
    </div>
  );
}
