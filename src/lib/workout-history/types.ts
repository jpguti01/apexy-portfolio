// Shared types for workout history (lista + drill-down + PR detection).

export type SetLogReadonly = {
  setNumber: number;
  weightKg: number | null;
  reps: number | null;
  loggedAt: string;
};

export type LogsJsonReadonly = Record<string, SetLogReadonly[]>;

export type HistoryCompletion = {
  id: string;
  plan_id: string | null;
  title: string;              // fallback se plan deletado
  description: string | null;
  started_at: string;         // ISO (pode usar completed_at se started_at null)
  completed_at: string;       // ISO
  duration_min: number | null;
  totalVolumeKg: number;      // computed: sum(weightKg * reps)
  exerciseCount: number;      // computed: number of exercise keys in logs_json
};

export type HistoryStats = {
  streak: number;
  weekSessions: number;
  weekVolume: number;
};

export type PRRecord = {
  exerciseKey: string;
  weightKg: number;
  reps: number;
  setNumber: number;
  isPr: boolean;
};
