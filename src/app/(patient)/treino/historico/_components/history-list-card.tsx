import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { HistoryCompletion } from "@/lib/workout-history/types";
import { formatRelativeDate } from "@/lib/workout-history/format-date";

interface Props {
  completion: HistoryCompletion;
  today: Date;
}

function formatDuration(min: number | null): string {
  if (min === null || min === undefined) return "—";
  if (min < 60) return `${min}m`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${h}h${String(m).padStart(2, "0")}`;
}

function formatVolume(kg: number): string {
  if (kg === 0) return "—";
  if (kg >= 1000) return `${(kg / 1000).toFixed(1).replace(".", ",")}k kg`;
  return `${kg} kg`;
}

export function HistoryListCard({ completion, today }: Props) {
  const dateLabel = formatRelativeDate(new Date(completion.completed_at), today);
  const ariaLabel = `Sessão ${dateLabel} · ${completion.title} · ${formatDuration(completion.duration_min)} · ${formatVolume(completion.totalVolumeKg)} · ${completion.exerciseCount} exercícios`;
  return (
    <Link
      href={`/treino/historico/${completion.id}`}
      aria-label={ariaLabel}
      className="block rounded-card border border-[var(--color-border)] bg-surface p-4 hover:bg-app-bg transition-colors"
    >
      <p className="text-[10px] uppercase tracking-wider text-text-faint">{dateLabel}</p>
      <p className="text-sm font-medium text-text-primary mt-1 truncate">
        {completion.title}
        {completion.description ? <span className="text-text-muted">: {completion.description}</span> : null}
      </p>
      <div className="flex items-center gap-3 mt-3 text-xs text-text-muted">
        <span className="font-mono tabular-nums">{formatDuration(completion.duration_min)}</span>
        <span className="text-text-faint">·</span>
        <span className="font-mono tabular-nums">{formatVolume(completion.totalVolumeKg)}</span>
        <span className="text-text-faint">·</span>
        <span className="font-mono tabular-nums">{completion.exerciseCount} ex</span>
        <ChevronRight size={14} className="ml-auto text-text-faint" aria-hidden="true" />
      </div>
    </Link>
  );
}
