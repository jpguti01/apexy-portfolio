"use client";

interface Props {
  total: number;
  currentIndex: number;
  completedIds: Set<string>;
  exerciseIds: string[];
  onJump?: (index: number) => void;
}

export function ProgressDots({ total, currentIndex, completedIds, exerciseIds, onJump }: Props) {
  return (
    <ul
      className="flex items-center justify-center gap-1.5 px-4"
      role="list"
      aria-label={`Progresso do treino: exercício ${currentIndex + 1} de ${total}`}
    >
      {Array.from({ length: total }).map((_, i) => {
        const isCurrent = i === currentIndex;
        const isCompleted = completedIds.has(exerciseIds[i]);
        const cls = isCurrent
          ? "bg-brand-primary w-6 h-1.5"
          : isCompleted
          ? "bg-brand-primary/60 w-1.5 h-1.5"
          : "bg-[var(--color-border-mid)] w-1.5 h-1.5";
        return (
          <li key={i}>
            <button
              type="button"
              onClick={() => onJump?.(i)}
              aria-label={`Ir para exercício ${i + 1}`}
              className={`block rounded-full transition-all ${cls}`}
            />
          </li>
        );
      })}
    </ul>
  );
}
