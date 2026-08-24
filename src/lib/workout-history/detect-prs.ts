import type { LogsJsonReadonly, PRRecord } from "./types";

interface Args {
  currentLogs: LogsJsonReadonly;
  historicalCompletions: Array<{ id: string; logs_json: LogsJsonReadonly | null }>;
  currentCompletionId: string;
}

function scoreOfSet(weightKg: number | null, reps: number | null): number {
  return (weightKg ?? 0) * (reps ?? 0);
}

interface BestSet {
  weightKg: number;
  reps: number;
  setNumber: number;
  score: number;
}

function bestSetIn(logs: LogsJsonReadonly | null, exerciseKey: string): BestSet | null {
  if (!logs || !logs[exerciseKey]) return null;
  let best: BestSet | null = null;
  for (const s of logs[exerciseKey]) {
    const score = scoreOfSet(s.weightKg, s.reps);
    if (score <= 0) continue;
    if (!best || score > best.score) {
      best = {
        weightKg: s.weightKg ?? 0,
        reps: s.reps ?? 0,
        setNumber: s.setNumber,
        score,
      };
    }
  }
  return best;
}

export function detectPrs({
  currentLogs,
  historicalCompletions,
  currentCompletionId,
}: Args): Map<string, PRRecord> {
  const out = new Map<string, PRRecord>();
  const filteredHistorical = historicalCompletions.filter((c) => c.id !== currentCompletionId);

  for (const exerciseKey in currentLogs) {
    const currentBest = bestSetIn(currentLogs, exerciseKey);
    if (!currentBest) continue;

    let historicalMax = 0;
    for (const c of filteredHistorical) {
      const b = bestSetIn(c.logs_json, exerciseKey);
      if (b && b.score > historicalMax) historicalMax = b.score;
    }

    const isPr = currentBest.score > historicalMax;
    out.set(exerciseKey, {
      exerciseKey,
      weightKg: currentBest.weightKg,
      reps: currentBest.reps,
      setNumber: currentBest.setNumber,
      isPr,
    });
  }

  return out;
}
