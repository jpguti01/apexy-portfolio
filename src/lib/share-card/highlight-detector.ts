import type { Highlight } from "./types";

export interface DetectorInput {
  todayCompletion: {
    durationMin: number;
    totalVolumeKg: number;
    planId: string | null;
    completedAt: Date;
    logsByExercise: Record<string, {
      exerciseName: string;
      sets: Array<{ weightKg: number | null; reps: number | null }>;
    }>;
  };
  history: {
    bestByExercise: Record<string, number>;
    streakDaysIncludingToday: number;
    monthlyVolumeBySamePlan: number[];
    weeklyMaxDurationMin: number;
  };
  hr: {
    avgBpm: number;
    maxBpm: number;
    z4Minutes: number;
  } | null;
  patientAgeYears: number;
}

const STREAK_MILESTONES = [7, 30, 100, 365];
const Z4_MIN_THRESHOLD = 30;
const TONNAGE_DURATION_HOUR = 60;

function formatDuration(min: number): string {
  if (min >= TONNAGE_DURATION_HOUR) {
    const h = Math.floor(min / 60);
    const m = min % 60;
    return m > 0 ? `${h}h${m}min` : `${h}h`;
  }
  return `${min}min`;
}

function detectPR(input: DetectorInput): Highlight | null {
  const { logsByExercise } = input.todayCompletion;
  const { bestByExercise } = input.history;

  let topPr: {
    exerciseName: string;
    weight: number;
    reps: number;
    delta: number;
    /** weight*reps - prevBest, pra rankear o "maior salto" entre PRs concorrentes */
    jump: number;
  } | null = null;
  for (const [exerciseId, log] of Object.entries(logsByExercise)) {
    const prevBest = bestByExercise[exerciseId];
    if (prevBest === undefined || prevBest === 0) continue;
    for (const set of log.sets) {
      const w = set.weightKg ?? 0;
      const r = set.reps ?? 0;
      if (w <= 0 || r <= 0) continue;
      const score = w * r;
      if (score > prevBest) {
        const jump = score - prevBest;
        const delta = w - Math.round(prevBest / r);
        if (!topPr || jump > topPr.jump) {
          topPr = { exerciseName: log.exerciseName, weight: w, reps: r, delta, jump };
        }
      }
    }
  }
  if (!topPr) return null;
  const deltaText = topPr.delta > 0 ? ` +${topPr.delta}kg` : "";
  return {
    type: "pr",
    label: "NOVO PR",
    detail: `${topPr.exerciseName}${deltaText} → ${topPr.weight}×${topPr.reps}`,
  };
}

function detectStreak(input: DetectorInput): Highlight | null {
  const days = input.history.streakDaysIncludingToday;
  if (!STREAK_MILESTONES.includes(days)) return null;
  return {
    type: "streak",
    label: `STREAK ${days}`,
    detail: `${days} dias seguidos`,
  };
}

function detectMonthVolume(input: DetectorInput): Highlight | null {
  const today = input.todayCompletion.totalVolumeKg;
  if (today === 0) return null;
  const others = input.history.monthlyVolumeBySamePlan;
  if (others.length === 0) return null;
  const maxOther = Math.max(...others);
  if (today <= maxOther) return null;
  return {
    type: "volume_month",
    label: "MAIOR DO MÊS",
    detail: `${today.toLocaleString("pt-BR")}kg`,
  };
}

function detectZ4(input: DetectorInput): Highlight | null {
  if (!input.hr) return null;
  if (input.hr.z4Minutes < Z4_MIN_THRESHOLD) return null;
  return {
    type: "hr_zone4",
    label: "ZONA 4",
    detail: `${input.hr.z4Minutes}min`,
  };
}

function detectDurationWeek(input: DetectorInput): Highlight | null {
  const today = input.todayCompletion.durationMin;
  if (today <= input.history.weeklyMaxDurationMin) return null;
  return {
    type: "duration_week",
    label: "MAIOR TREINO DA SEMANA",
    detail: formatDuration(today),
  };
}

export function detectHighlight(input: DetectorInput): Highlight {
  return (
    detectPR(input)
    ?? detectStreak(input)
    ?? detectMonthVolume(input)
    ?? detectZ4(input)
    ?? detectDurationWeek(input)
    ?? { type: "generic", label: "TREINO COMPLETO", detail: "" }
  );
}
