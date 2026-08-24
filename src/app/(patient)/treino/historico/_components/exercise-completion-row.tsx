import type { LogsJsonReadonly, PRRecord } from "@/lib/workout-history/types";
import { Check } from "lucide-react";
import { PrBadge } from "./pr-badge";

interface Props {
  exerciseKey: string;
  exerciseName: string;
  equipment: string | null;
  logs: LogsJsonReadonly[string];
  prRecord: PRRecord | null;
}

export function ExerciseCompletionRow({ exerciseKey, exerciseName, equipment, logs, prRecord }: Props) {
  return (
    <section className="space-y-2" aria-labelledby={`ex-${exerciseKey}`}>
      <h2 id={`ex-${exerciseKey}`} className="text-sm font-medium text-text-primary">
        {exerciseName}
        {equipment ? <span className="text-text-faint"> · {equipment}</span> : null}
      </h2>
      <ul className="space-y-1.5">
        {logs.map((s) => {
          const isPrSet = !!prRecord?.isPr && s.setNumber === prRecord.setNumber;
          return (
            <li key={s.setNumber} className="flex items-center gap-2 text-sm text-text-primary">
              <Check size={11} className="text-brand-primary flex-shrink-0" aria-hidden="true" />
              <span className="text-text-muted text-xs">Set {s.setNumber}:</span>
              <span className="font-mono tabular-nums">
                {s.weightKg !== null ? `${s.weightKg}kg` : "—"} × {s.reps !== null ? s.reps : "—"}
              </span>
              {isPrSet && <PrBadge />}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
