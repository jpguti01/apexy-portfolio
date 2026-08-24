"use client";

import type { ExerciseInPlan, SetLog } from "@/lib/workout-execution/types";
import { Exercise3DHero } from "./exercise-3d-hero";
import { ExerciseHeader } from "./exercise-header";
import { ProgressDots } from "./progress-dots";
import { ExerciseBottomSheet } from "./exercise-bottom-sheet";
import { SetLogRow } from "./set-log-row";

interface Props {
  exercise: ExerciseInPlan;
  currentIndex: number;
  total: number;
  exerciseIds: string[];
  completedIds: Set<string>;
  logs: SetLog[];
  bottomSheetSnap: "compact" | "expanded";
  onLogSet: (exerciseId: string, log: SetLog) => void;
  onExit: () => void;
  onPause: () => void;
  onJump: (index: number) => void;
  onSnapChange: (snap: "compact" | "expanded") => void;
}

export function ExerciseScreen({
  exercise, currentIndex, total, exerciseIds, completedIds,
  logs, bottomSheetSnap, onLogSet, onExit, onPause, onJump, onSnapChange,
}: Props) {
  const sets = Array.from({ length: exercise.default_sets }, (_, i) => i + 1);
  const lastLog = logs[logs.length - 1];

  return (
    <div className="relative w-full h-screen overflow-hidden bg-app-bg">
      <Exercise3DHero
        modelUrl={exercise.model_url}
        animationClip={exercise.animation_clip}
        animationStatus={exercise.animation_status}
        cameraPreset={exercise.camera_preset}
        speed={exercise.playback_speed}
        previewUrl={exercise.preview_url}
        thumbnailUrl={exercise.thumbnail_url}
        imageStartUrl={exercise.image_start_url}
        imageEndUrl={exercise.image_end_url}
        mediaSource={exercise.media_source}
        mediaReviewStatus={exercise.media_review_status}
        instructions={exercise.execution_steps}
        exerciseName={exercise.name}
        muscleGroup={exercise.muscle_group}
        equipment={exercise.equipment}
      />

      <ExerciseHeader
        exerciseName={exercise.name}
        currentIndex={currentIndex}
        total={total}
        onExit={onExit}
        onPause={onPause}
      />

      <div className="absolute top-[12vh] left-0 right-0 z-10">
        <ProgressDots
          total={total}
          currentIndex={currentIndex}
          completedIds={completedIds}
          exerciseIds={exerciseIds}
          onJump={onJump}
        />
      </div>

      <ExerciseBottomSheet snap={bottomSheetSnap} onSnapChange={onSnapChange}>
        <div className="flex items-center gap-3 py-2 mb-3">
          <p className="text-sm font-medium text-text-primary truncate flex-1">{exercise.name}</p>
          <p className="text-[10px] text-text-muted truncate">
            {[exercise.muscle_group, exercise.equipment].filter(Boolean).join(" · ")}
          </p>
        </div>

        <ul className="space-y-2 mb-4">
          {sets.map((setNum) => {
            const existing = logs[setNum - 1];
            const isCompleted = !!existing;
            const isCurrent = !isCompleted && setNum - 1 === logs.length;
            return (
              <li key={setNum}>
                <SetLogRow
                  setNumber={setNum}
                  totalSets={exercise.default_sets}
                  defaultRepsLabel={exercise.default_reps}
                  initialWeightKg={existing?.weightKg ?? lastLog?.weightKg ?? null}
                  initialReps={existing?.reps ?? lastLog?.reps ?? null}
                  isCompleted={isCompleted}
                  isCurrent={isCurrent}
                  onLog={(weightKg, reps) => {
                    onLogSet(exercise.id, {
                      setNumber: setNum,
                      weightKg,
                      reps,
                      loggedAt: new Date().toISOString(),
                    });
                  }}
                />
              </li>
            );
          })}
        </ul>

        {bottomSheetSnap === "expanded" && (
          <>
            {exercise.execution_steps && exercise.execution_steps.length > 0 && (
              <section className="mb-4">
                <p className="text-[10px] uppercase tracking-wider text-text-faint mb-2">Execução</p>
                <ol className="space-y-1.5 text-sm text-text-primary">
                  {exercise.execution_steps.map((s, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="text-text-faint w-4">{i + 1}.</span>
                      <span className="flex-1">{s}</span>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {exercise.common_mistakes && exercise.common_mistakes.length > 0 && (
              <section className="mb-4">
                <p className="text-[10px] uppercase tracking-wider text-text-faint mb-2">Erros comuns</p>
                <ul className="space-y-1 text-sm text-text-primary">
                  {exercise.common_mistakes.map((m, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="text-text-faint">•</span>
                      <span className="flex-1">{m}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {exercise.breathing_pattern && (
              <section className="mb-4">
                <p className="text-[10px] uppercase tracking-wider text-text-faint mb-1">Respiração</p>
                <p className="text-sm text-text-primary">{exercise.breathing_pattern}</p>
              </section>
            )}

            {exercise.notes && (
              <section className="mb-4">
                <p className="text-[10px] uppercase tracking-wider text-text-faint mb-1">Notas do treinador</p>
                <p className="text-sm text-text-primary">{exercise.notes}</p>
              </section>
            )}
          </>
        )}
      </ExerciseBottomSheet>
    </div>
  );
}
