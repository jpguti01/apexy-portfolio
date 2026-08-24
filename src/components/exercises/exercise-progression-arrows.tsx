"use client";

import { ArrowUp, ArrowDown } from "lucide-react";

interface Props {
  /** Has regression target (something easier) */
  hasRegression: boolean;
  /** Has progression target (something harder) */
  hasProgression: boolean;
  onRegress: () => void;
  onProgress: () => void;
  disabled?: boolean;
}

export function ExerciseProgressionArrows({
  hasRegression,
  hasProgression,
  onRegress,
  onProgress,
  disabled,
}: Props) {
  if (!hasRegression && !hasProgression) return null;
  return (
    <div className="flex items-center gap-0.5">
      {hasRegression && (
        <button
          type="button"
          onClick={onRegress}
          disabled={disabled}
          title="Substituir por versão mais fácil"
          aria-label="Substituir por versão mais fácil"
          className="w-6 h-6 flex items-center justify-center rounded text-text-muted hover:text-brand-primary hover:bg-[var(--material-control)] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ArrowDown size={11} aria-hidden="true" />
        </button>
      )}
      {hasProgression && (
        <button
          type="button"
          onClick={onProgress}
          disabled={disabled}
          title="Substituir por versão mais difícil"
          aria-label="Substituir por versão mais difícil"
          className="w-6 h-6 flex items-center justify-center rounded text-text-muted hover:text-brand-primary hover:bg-[var(--material-control)] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ArrowUp size={11} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
