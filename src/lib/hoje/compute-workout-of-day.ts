import type {
  WorkoutHeroState,
  WorkoutHeroPlan,
  WorkoutHeroFirstExercise,
  WorkoutHeroCompletion,
} from "./types";

export type RawPlan = {
  id: string;
  title: string;
  description: string | null;
  day_of_week: string | null;
  created_at: string;
  exercises: Array<{
    library_id: string | null;
    default_sets: number | null;
    default_rest_seconds: number | null;
  }>;
  firstExerciseLibrary: {
    id: string;
    model_url: string | null;
    animation_clip: string | null;
    animation_status: string | null;
    camera_preset: string | null;
    playback_speed: number | null;
    preview_url: string | null;
    thumbnail_url: string | null;
    image_start_url: string | null;
    image_end_url: string | null;
    media_source: string | null;
    media_review_status: string | null;
  } | null;
};

type RawSetLog = { setNumber: number; weightKg: number | null; reps: number | null; loggedAt: string };
type RawLogsJson = Record<string, RawSetLog[]>;

export type RawCompletion = {
  id: string;
  plan_id: string;
  completed_at: string;
  duration_min: number | null;
  logs_json: RawLogsJson | null;
};

interface ComputeArgs {
  plans: RawPlan[];
  completions: RawCompletion[];
  today: Date;
}

const DAY_KEYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sab"] as const;

function dayKeyFor(d: Date): string {
  return DAY_KEYS[d.getDay()];
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
}

function endOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
}

function summarizeCompletion(c: RawCompletion): WorkoutHeroCompletion {
  let totalVolumeKg = 0;
  if (c.logs_json) {
    for (const exId in c.logs_json) {
      for (const s of c.logs_json[exId]) {
        totalVolumeKg += (s.weightKg ?? 0) * (s.reps ?? 0);
      }
    }
  }
  return {
    id: c.id,
    duration_min: c.duration_min,
    total_volume_kg: Math.round(totalVolumeKg),
  };
}

function summarizePlan(p: RawPlan): WorkoutHeroPlan {
  const exercises = p.exercises;
  const exerciseCount = exercises.length;
  const totalSets = exercises.reduce((acc, e) => acc + (e.default_sets ?? 3), 0);
  const setsAvg = exerciseCount > 0 ? Math.round(totalSets / exerciseCount) : 0;
  // Estimativa mobile do treino completo: execucao, descanso, troca de aparelho
  // e aquecimento leve. Em um plano com 7 exercicios x 3 series, fica ~80 min.
  const activeMinutesEstimate = totalSets * 0.5;
  const transitionMinutesEstimate = exerciseCount * 10;
  const estimatedMinutes = Math.max(1, Math.round(activeMinutesEstimate + transitionMinutesEstimate));
  return {
    id: p.id,
    title: p.title,
    description: p.description,
    day_of_week: p.day_of_week,
    exerciseCount,
    estimatedMinutes,
    defaultSetsAvg: setsAvg,
  };
}

export function computeWorkoutOfDay(args: ComputeArgs): WorkoutHeroState {
  const todayKey = dayKeyFor(args.today);
  const dayStart = startOfDay(args.today);
  const dayEnd = endOfDay(args.today);

  // 1. Filtrar planos do day_of_week corrente
  const candidatePlans = args.plans
    .filter((p) => p.day_of_week === todayKey)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));

  if (candidatePlans.length === 0) return { kind: "rest" };

  const plan = candidatePlans[0];

  // 2. Sem exercícios → rest
  if (plan.exercises.length === 0) return { kind: "rest" };

  // 3. Tem completion hoje pro plan_id?
  const todaysCompletion = args.completions.find((c) => {
    if (c.plan_id !== plan.id) return false;
    const ts = new Date(c.completed_at).getTime();
    return ts >= dayStart.getTime() && ts <= dayEnd.getTime();
  });

  const planSummary = summarizePlan(plan);

  if (todaysCompletion) {
    return {
      kind: "completed",
      plan: planSummary,
      completion: summarizeCompletion(todaysCompletion),
    };
  }

  // 4. Primeiro exercício tem library_id válido com model_url?
  if (!plan.firstExerciseLibrary) {
    return { kind: "no-library", plan: planSummary };
  }

  const firstExercise: WorkoutHeroFirstExercise = {
    library_id: plan.firstExerciseLibrary.id,
    model_url: plan.firstExerciseLibrary.model_url,
    animation_clip: plan.firstExerciseLibrary.animation_clip,
    animation_status: plan.firstExerciseLibrary.animation_status,
    camera_preset: plan.firstExerciseLibrary.camera_preset,
    playback_speed: plan.firstExerciseLibrary.playback_speed,
    preview_url: plan.firstExerciseLibrary.preview_url,
    thumbnail_url: plan.firstExerciseLibrary.thumbnail_url,
    image_start_url: plan.firstExerciseLibrary.image_start_url,
    image_end_url: plan.firstExerciseLibrary.image_end_url,
    media_source: plan.firstExerciseLibrary.media_source,
    media_review_status: plan.firstExerciseLibrary.media_review_status,
  };

  return { kind: "default", plan: planSummary, firstExercise };
}
