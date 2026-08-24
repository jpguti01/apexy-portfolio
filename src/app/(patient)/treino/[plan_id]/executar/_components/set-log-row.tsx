"use client";

import { memo, useState } from "react";
import { Check } from "lucide-react";

interface Props {
  setNumber: number;
  totalSets: number;
  defaultRepsLabel: string | null;     // ex: "8-12"
  initialWeightKg: number | null;
  initialReps: number | null;
  isCompleted: boolean;
  isCurrent: boolean;
  onLog: (weightKg: number, reps: number) => void;
}

function SetLogRowImpl({
  setNumber, totalSets, defaultRepsLabel,
  initialWeightKg, initialReps,
  isCompleted, isCurrent, onLog,
}: Props) {
  const [weight, setWeight] = useState(initialWeightKg !== null ? String(initialWeightKg) : "");
  const [reps, setReps] = useState(initialReps !== null ? String(initialReps) : "");

  if (isCompleted) {
    return (
      <div className="flex items-center gap-3 py-2 px-3 rounded-input bg-brand-primary-soft-15 border border-[var(--color-border)]">
        <span className="w-6 h-6 rounded-full bg-brand-primary/20 flex items-center justify-center">
          <Check size={12} className="text-brand-primary" aria-hidden="true" />
        </span>
        <span className="text-xs text-text-muted">Série {setNumber}/{totalSets}</span>
        <span className="ml-auto text-sm font-mono text-text-primary">{initialWeightKg ?? "—"}kg × {initialReps ?? "—"}</span>
      </div>
    );
  }

  const canSubmit = isCurrent && Number(weight) >= 0 && Number(reps) > 0;

  function sanitize(v: string): string {
    return v.replace(/[^0-9.,]/g, "").replace(",", ".");
  }

  function handleSubmit() {
    if (!canSubmit) return;
    onLog(Number(weight), Math.round(Number(reps)));
  }

  return (
    <div className={`py-2 px-3 rounded-input border ${isCurrent ? "border-brand-primary-soft-30 bg-brand-primary-soft-5" : "border-[var(--color-border)] bg-app-bg"}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-text-muted">Série {setNumber}/{totalSets}</span>
        {defaultRepsLabel && <span className="text-[10px] text-text-faint">alvo: {defaultRepsLabel} reps</span>}
      </div>
      <div className="flex items-center gap-2">
        <label className="flex-1">
          <span className="sr-only">{`Peso em quilos da série ${setNumber}`}</span>
          <input
            type="text"
            inputMode="decimal"
            value={weight}
            onChange={(e) => setWeight(sanitize(e.target.value))}
            placeholder="0"
            disabled={!isCurrent}
            className="w-full bg-app-bg border border-[var(--color-border)] rounded-input px-3 py-2 text-base font-mono text-text-primary text-center disabled:opacity-60"
            aria-label={`Peso em quilos da série ${setNumber}`}
          />
          <span className="block text-[10px] text-text-faint text-center mt-0.5">kg</span>
        </label>
        <span className="text-text-faint">×</span>
        <label className="flex-1">
          <span className="sr-only">{`Repetições da série ${setNumber}`}</span>
          <input
            type="text"
            inputMode="numeric"
            value={reps}
            onChange={(e) => setReps(sanitize(e.target.value))}
            placeholder="0"
            disabled={!isCurrent}
            className="w-full bg-app-bg border border-[var(--color-border)] rounded-input px-3 py-2 text-base font-mono text-text-primary text-center disabled:opacity-60"
            aria-label={`Repetições da série ${setNumber}`}
          />
          <span className="block text-[10px] text-text-faint text-center mt-0.5">reps</span>
        </label>
      </div>
      {isCurrent && (
        <button
          type="button"
          onClick={handleSubmit}
          disabled={!canSubmit}
          className="mt-3 w-full h-12 rounded-card bg-brand-primary text-app-bg font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity"
          style={canSubmit ? { boxShadow: "0 0 24px rgba(212,245,106,0.25)" } : undefined}
        >
          Feito <Check size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export const SetLogRow = memo(SetLogRowImpl);
