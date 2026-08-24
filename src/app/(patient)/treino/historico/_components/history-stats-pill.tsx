"use client";

import { Flame, Activity, Dumbbell } from "lucide-react";
import type { HistoryStats } from "@/lib/workout-history/types";

interface Props {
  stats: HistoryStats;
}

export function HistoryStatsPill({ stats }: Props) {
  const { streak, weekSessions, weekVolume } = stats;
  const volumeLabel = weekVolume >= 1000
    ? `${(weekVolume / 1000).toFixed(1).replace(".", ",")}k kg`
    : `${weekVolume} kg`;
  return (
    <div
      className="flex items-center justify-between gap-2 px-4 py-3 rounded-full bg-surface border border-[var(--color-border)]"
      aria-label={`Estatísticas do treino: streak ${streak} dias, ${weekSessions} sessões essa semana, ${volumeLabel} de volume essa semana`}
    >
      <div className="flex items-center gap-1.5 text-sm text-text-primary">
        <Flame size={14} className="text-brand-primary" aria-hidden="true" />
        <span className="font-mono tabular-nums">{streak}d</span>
      </div>
      <span className="text-text-faint">·</span>
      <div className="flex items-center gap-1.5 text-sm text-text-primary">
        <Activity size={14} className="text-brand-primary" aria-hidden="true" />
        <span className="font-mono tabular-nums">{weekSessions}/sem</span>
      </div>
      <span className="text-text-faint">·</span>
      <div className="flex items-center gap-1.5 text-sm text-text-primary">
        <Dumbbell size={14} className="text-brand-primary" aria-hidden="true" />
        <span className="font-mono tabular-nums">{volumeLabel}</span>
      </div>
    </div>
  );
}
