"use client";

import { Film, Globe, Lock, Star } from "lucide-react";
import type { Tables } from "@/types/database";
import { resolveExerciseMedia } from "@/lib/exercises/media";
import { ExerciseThumb } from "./exercise-thumb";

type Exercise = Tables<"exercise_library">;

interface Props {
  exercise: Exercise;
  onClick: () => void;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  isLocked: boolean;
  lockedTier?: "pro" | "master" | null;
  hasPro: boolean;
}

export function ExerciseCard({
  exercise,
  onClick,
  isFavorite,
  onToggleFavorite,
  isLocked,
  lockedTier,
  hasPro,
}: Props) {
  const media = resolveExerciseMedia(exercise);

  return (
    <div
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onClick();
        }
      }}
      role="button"
      tabIndex={0}
      className="group flex flex-col bg-surface border border-[var(--color-border)] rounded-card overflow-hidden hover:border-brand-primary-soft-30 transition-colors cursor-pointer"
    >
      <div className="relative aspect-square w-full bg-app-bg">
        <ExerciseThumb
          src={media.posterUrl}
          previewSrc={media.previewUrl}
          name={exercise.name}
          muscleGroup={exercise.muscle_group}
          equipment={exercise.equipment}
          size={240}
          className="absolute inset-0 w-full h-full object-cover"
        />

        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onToggleFavorite();
          }}
          className={`absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center bg-app-bg/80 backdrop-blur transition-colors ${
            isFavorite ? "text-[#EAB308]" : "text-text-muted hover:text-[#EAB308]"
          }`}
          aria-label={isFavorite ? "Desfavoritar" : "Favoritar"}
        >
          <Star size={12} fill={isFavorite ? "currentColor" : "none"} />
        </button>

        {isLocked && (
          <span className="absolute top-2 left-2 inline-flex items-center gap-1 text-[10px] uppercase tracking-wider font-bold rounded-full px-2 py-0.5 bg-brand-primary-soft-15 text-brand-primary border border-brand-primary-soft-30">
            <Lock size={9} aria-hidden="true" />
            {lockedTier === "master" ? "Master" : "Pro"}
          </span>
        )}

        {!isLocked && exercise.is_public && (lockedTier === "pro" || lockedTier === "master") && hasPro && (
          <span className="absolute top-2 left-2 text-[9px] uppercase tracking-wider text-[#EAB308] bg-[#EAB308]/15 border border-[#EAB308]/30 rounded-full px-1.5 py-0.5 flex items-center gap-0.5">
            <Lock size={8} aria-hidden="true" />
            {lockedTier === "master" ? "Master" : "Pro"}
          </span>
        )}

        {!isLocked && media.needsMediaReview && (
          <span className="absolute bottom-2 left-2 text-[9px] uppercase tracking-wider text-[#F59E0B] bg-app-bg/80 border border-[#F59E0B]/30 rounded-full px-1.5 py-0.5">
            Revisar midia
          </span>
        )}
      </div>

      <div className="p-3 flex flex-col gap-1.5 flex-1">
        <p className="text-sm font-medium text-text-primary line-clamp-2 leading-tight">{exercise.name}</p>
        <div className="flex items-center gap-1 text-[10px] text-text-muted">
          <span>{exercise.muscle_group}</span>
          {exercise.equipment ? (
            <>
              <span className="text-text-faint">·</span>
              <span>{exercise.equipment}</span>
            </>
          ) : null}
          {exercise.is_public && (
            <span className="ml-auto">
              <Globe size={9} className="text-[#9cc84a]" aria-label="Publico" />
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 mt-auto pt-2 border-t border-[var(--color-border)] text-[10px] text-text-muted">
          <Film size={10} aria-hidden="true" className={media.hasAnyVisual ? "text-brand-primary" : "text-text-faint"} />
          <span>{media.hasAnyVisual ? "Midia pronta" : "Sem midia aprovada"}</span>
        </div>
      </div>
    </div>
  );
}
