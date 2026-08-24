"use client";

import type { Exercise } from "./types";

const toNum = (s: string) => { const v = parseFloat(s); return isNaN(v) ? 0 : v; };

interface Props {
  exercises: Exercise[];
}

export function SessionVolume({ exercises }: Props) {
  const totalSets = exercises.reduce((s, e) => s + toNum(e.sets), 0);
  const totalRest = exercises.reduce((s, e) => s + toNum(e.sets) * toNum(e.rest_seconds), 0);
  const totalActiveSeconds = totalSets * 30;
  const totalSeconds = totalActiveSeconds + totalRest;
  const totalMinutes = Math.round(totalSeconds / 60);

  return (
    <div className="bg-[var(--material-card)] rounded-lg border border-[var(--color-hairline)] p-4 space-y-2">
      <p className="text-[10px] font-semibold text-text-muted uppercase tracking-widest">Volume da sessão</p>
      <div className="grid grid-cols-3 gap-3 text-xs">
        <div>
          <p className="text-text-muted">Total de séries</p>
          <p className="text-text-primary font-semibold mt-0.5">{totalSets.toFixed(0)}</p>
        </div>
        <div>
          <p className="text-text-muted">Tempo de descanso</p>
          <p className="text-text-primary font-semibold mt-0.5">{Math.round(totalRest / 60)} min</p>
        </div>
        <div>
          <p className="text-text-muted">Tempo estimado</p>
          <p className="text-text-primary font-semibold mt-0.5">~{totalMinutes} min</p>
        </div>
      </div>
      <p className="text-[10px] text-text-muted/70">Estimativa baseada em 30s de execução por série.</p>
    </div>
  );
}
