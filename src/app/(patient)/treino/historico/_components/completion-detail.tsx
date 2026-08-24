import Link from "next/link";
import { Play, ChevronRight } from "lucide-react";
import type { LogsJsonReadonly, PRRecord } from "@/lib/workout-history/types";
import { ExerciseCompletionRow } from "./exercise-completion-row";

interface CompletionShape {
  id: string;
  plan_id: string | null;
  title: string;
  description: string | null;
  started_at: string;
  completed_at: string;
  duration_min: number | null;
  logs: LogsJsonReadonly;
}

interface ExerciseDisplay {
  exerciseKey: string;
  exerciseName: string;
  equipment: string | null;
}

interface Props {
  completion: CompletionShape;
  exercises: ExerciseDisplay[];
  prs: Map<string, PRRecord>;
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

function sumVolume(logs: LogsJsonReadonly): number {
  let total = 0;
  for (const k in logs) {
    for (const s of logs[k]) total += (s.weightKg ?? 0) * (s.reps ?? 0);
  }
  return Math.round(total);
}

function formatTimeRange(startedAt: string, completedAt: string): string {
  const start = new Date(startedAt);
  const end = new Date(completedAt);
  const fmt = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  return `${fmt(start)} → ${fmt(end)}`;
}

function formatFullDate(iso: string): string {
  const d = new Date(iso);
  const days = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
  const months = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  return `${days[d.getDay()].charAt(0).toUpperCase() + days[d.getDay()].slice(1)} · ${d.getDate()} de ${months[d.getMonth()]}`;
}

export function CompletionDetail({ completion, exercises, prs }: Props) {
  const totalVolumeKg = sumVolume(completion.logs);
  const exerciseCount = exercises.length;
  const hasLogs = exerciseCount > 0;

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-syne text-xl font-semibold text-text-primary leading-tight">
          {completion.title}
          {completion.description ? <span className="text-text-muted">: {completion.description}</span> : null}
        </h1>
        <p className="text-xs text-text-muted mt-1">
          {formatFullDate(completion.completed_at)} · {formatTimeRange(completion.started_at, completion.completed_at)}
        </p>
      </header>

      <section className="grid grid-cols-3 gap-3 text-center" aria-label="Estatísticas da sessão">
        <div className="rounded-card border border-[var(--color-border)] bg-surface p-3">
          <p className="font-syne text-xl text-brand-primary tabular-nums">{formatDuration(completion.duration_min)}</p>
          <p className="text-[10px] text-text-faint uppercase tracking-wider mt-1">Tempo</p>
        </div>
        <div className="rounded-card border border-[var(--color-border)] bg-surface p-3">
          <p className="font-syne text-xl text-brand-primary tabular-nums">{formatVolume(totalVolumeKg)}</p>
          <p className="text-[10px] text-text-faint uppercase tracking-wider mt-1">Volume</p>
        </div>
        <div className="rounded-card border border-[var(--color-border)] bg-surface p-3">
          <p className="font-syne text-xl text-brand-primary tabular-nums">{exerciseCount}</p>
          <p className="text-[10px] text-text-faint uppercase tracking-wider mt-1">Exercícios</p>
        </div>
      </section>

      {!hasLogs ? (
        <div className="rounded-card border border-[var(--color-border)] bg-surface p-4 text-center text-xs text-text-muted">
          Sem detalhes de séries (treino registrado antes do log automatizado).
        </div>
      ) : (
        <div className="space-y-5">
          {exercises.map((ex) => {
            const logs = completion.logs[ex.exerciseKey] ?? [];
            const prRecord = prs.get(ex.exerciseKey) ?? null;
            return (
              <ExerciseCompletionRow
                key={ex.exerciseKey}
                exerciseKey={ex.exerciseKey}
                exerciseName={ex.exerciseName}
                equipment={ex.equipment}
                logs={logs}
                prRecord={prRecord}
              />
            );
          })}
        </div>
      )}

      {completion.plan_id && (
        <Link
          href={`/treino/${completion.plan_id}/executar`}
          className="mt-4 w-full h-12 rounded-card bg-brand-primary text-app-bg font-semibold flex items-center justify-center gap-1.5 text-sm"
          style={{ boxShadow: "0 0 20px rgba(212,245,106,0.2)" }}
        >
          <Play size={14} aria-hidden="true" />
          Repetir esse treino
          <ChevronRight size={14} aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
