"use client";

import { Activity } from "lucide-react";
import type { MuscleVolume } from "@/lib/exercises/volume-score";

interface Props {
  muscles: Record<string, MuscleVolume>;
}

export function ExerciseVolumeHeatmap({ muscles }: Props) {
  const entries = Object.entries(muscles).sort((a, b) => b[1].score - a[1].score);
  if (entries.length === 0) return null;

  const maxScore = Math.max(...entries.map(([, v]) => v.score), 1);

  return (
    <div className="rounded-card border border-[var(--color-border)] bg-surface p-4">
      <div className="flex items-center gap-2 mb-3">
        <Activity size={14} className="text-brand-primary" aria-hidden="true" />
        <h3 className="text-sm font-medium text-text-primary">Volume por grupo muscular</h3>
        <span className="text-[10px] text-text-faint ml-auto">
          Primário 1.0 · Secundário 0.5
        </span>
      </div>
      <ul className="space-y-1.5">
        {entries.map(([muscle, v]) => {
          const width = Math.max(4, Math.round((v.score / maxScore) * 100));
          return (
            <li key={muscle} className="flex items-center gap-2 text-xs">
              <span className="w-28 text-text-muted truncate">{muscle}</span>
              <div className="flex-1 bg-app-bg rounded-full h-2 overflow-hidden">
                <div
                  className="bg-brand-primary h-full rounded-full transition-all"
                  style={{ width: `${width}%` }}
                  aria-hidden="true"
                />
              </div>
              <span className="text-text-faint w-16 text-right tabular-nums">
                {v.sets}s · {v.score.toFixed(1)}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
