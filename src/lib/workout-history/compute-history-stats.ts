import type { HistoryStats, LogsJsonReadonly } from "./types";

interface Completion {
  completed_at: string;
  logs_json: LogsJsonReadonly | null;
}

interface ComputeArgs {
  completions: Completion[];
  today: Date;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function startOfWeekMon(d: Date): Date {
  const dow = d.getDay(); // 0=Sun..6=Sat
  const diff = dow === 0 ? -6 : 1 - dow; // distance to Monday
  const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() + diff, 0, 0, 0, 0);
  return monday;
}

function sumLogsVolume(logs: LogsJsonReadonly | null): number {
  if (!logs) return 0;
  let total = 0;
  for (const exId in logs) {
    for (const s of logs[exId]) {
      total += (s.weightKg ?? 0) * (s.reps ?? 0);
    }
  }
  return total;
}

export function computeHistoryStats({ completions, today }: ComputeArgs): HistoryStats {
  if (completions.length === 0) {
    return { streak: 0, weekSessions: 0, weekVolume: 0 };
  }

  // Set de dayKeys com pelo menos 1 completion
  const dayKeysSet = new Set<string>();
  for (const c of completions) {
    dayKeysSet.add(dayKey(new Date(c.completed_at)));
  }

  // Streak: percorre retrocedendo de today. Grace de 1 dia (se hoje sem completion, começa de ontem).
  let streak = 0;
  const cursor = new Date(today);
  // grace: se hoje não tem, tenta começar de ontem
  if (!dayKeysSet.has(dayKey(cursor))) {
    cursor.setTime(cursor.getTime() - DAY_MS);
  }
  while (dayKeysSet.has(dayKey(cursor))) {
    streak++;
    cursor.setTime(cursor.getTime() - DAY_MS);
  }

  // Week sessions + volume desde segunda-feira da semana atual
  const weekStart = startOfWeekMon(today);
  const weekStartMs = weekStart.getTime();
  let weekSessions = 0;
  let weekVolume = 0;
  for (const c of completions) {
    const ts = new Date(c.completed_at).getTime();
    if (ts < weekStartMs) continue;
    weekSessions++;
    weekVolume += sumLogsVolume(c.logs_json);
  }

  return { streak, weekSessions, weekVolume: Math.round(weekVolume) };
}
