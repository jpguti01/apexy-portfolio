import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  detectHighlight,
  resolveMany,
  type DetectorInput,
  type CompletionExerciseLog,
  type Highlight,
} from "@/lib/share-card";

interface RawSet {
  setNumber?: number;
  weightKg?: number | null;
  reps?: number | null;
  loggedAt?: string;
}
type LogsJson = Record<string, RawSet[]>;

function sumLogsVolume(logs: LogsJson): number {
  let total = 0;
  for (const sets of Object.values(logs)) {
    for (const s of sets) {
      const w = s.weightKg ?? 0;
      const r = s.reps ?? 0;
      if (w > 0 && r > 0) total += w * r;
    }
  }
  return total;
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  let body: { completionId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  if (!body.completionId) return NextResponse.json({ error: "completionId_required" }, { status: 400 });

  // Resolve patient_id pra autorização
  const { data: profile } = await supabase
    .from("profiles").select("id").eq("user_id", user.id).maybeSingle();
  if (!profile) return NextResponse.json({ error: "no_profile" }, { status: 401 });
  const { data: patient } = await supabase
    .from("patients").select("id, birth_date").eq("profile_id", profile.id).maybeSingle();
  if (!patient) return NextResponse.json({ error: "no_patient" }, { status: 401 });

  // Completion (RLS já garante ownership, mas filtramos por patient_id como defesa)
  const { data: completion, error: cErr } = await supabase
    .from("workout_completions")
    .select("id, patient_id, plan_id, started_at, completed_at, duration_min, logs_json, hr_avg_bpm, hr_max_bpm, z4_minutes, date")
    .eq("id", body.completionId)
    .eq("patient_id", patient.id)
    .maybeSingle();
  if (cErr || !completion) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const logsJson = (completion.logs_json ?? {}) as LogsJson;
  const planExerciseIds = Object.keys(logsJson);

  // Resolve workout_plan_exercises → name + library_id
  const planExerciseMap = new Map<string, { name: string; library_id: string | null }>();
  if (planExerciseIds.length > 0) {
    const { data: planExercises } = await supabase
      .from("workout_plan_exercises")
      .select("id, name, library_id")
      .in("id", planExerciseIds);
    for (const e of planExercises ?? []) {
      planExerciseMap.set(e.id, { name: e.name, library_id: e.library_id });
    }
  }

  // Resolve exercise_library → muscle groups
  const libraryIds = [...planExerciseMap.values()]
    .map((p) => p.library_id)
    .filter((id): id is string => !!id);
  const libraryMap = new Map<string, { primary_muscles: string[] | null; muscle_group: string }>();
  if (libraryIds.length > 0) {
    const { data: libRows } = await supabase
      .from("exercise_library")
      .select("id, primary_muscles, muscle_group")
      .in("id", libraryIds);
    for (const r of libRows ?? []) libraryMap.set(r.id, r);
  }

  // PR: best por workout_plan_exercises.id histórico (últimos 200 completions)
  // Nota: PR escopo plan_exercise (não exercise_library global) — v1 aceitável.
  const { data: prevCompletions } = await supabase
    .from("workout_completions")
    .select("logs_json")
    .eq("patient_id", patient.id)
    .neq("id", completion.id)
    .order("completed_at", { ascending: false })
    .limit(200);
  const bestByExercise: Record<string, number> = {};
  for (const c of prevCompletions ?? []) {
    const logs = (c.logs_json ?? {}) as LogsJson;
    for (const [exId, sets] of Object.entries(logs)) {
      for (const s of sets) {
        const w = s.weightKg ?? 0;
        const r = s.reps ?? 0;
        const score = w * r;
        if (score > (bestByExercise[exId] ?? 0)) bestByExercise[exId] = score;
      }
    }
  }

  // Streak: dias seguidos com completion até hoje
  const { data: recentDates } = await supabase
    .from("workout_completions")
    .select("date")
    .eq("patient_id", patient.id)
    .not("date", "is", null)
    .order("date", { ascending: false })
    .limit(400);
  const dateSet = new Set((recentDates ?? []).map((r) => r.date).filter((d): d is string => !!d));
  let streak = 0;
  const cursor = new Date(completion.completed_at ?? completion.started_at ?? new Date());
  cursor.setUTCHours(0, 0, 0, 0);
  while (dateSet.has(cursor.toISOString().slice(0, 10))) {
    streak++;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  // Monthly volume mesmo split
  let monthlyVolumeBySamePlan: number[] = [];
  if (completion.plan_id) {
    const monthStart = new Date(completion.completed_at ?? new Date());
    monthStart.setUTCDate(1);
    monthStart.setUTCHours(0, 0, 0, 0);
    const { data: monthly } = await supabase
      .from("workout_completions")
      .select("logs_json")
      .eq("patient_id", patient.id)
      .eq("plan_id", completion.plan_id)
      .neq("id", completion.id)
      .gte("completed_at", monthStart.toISOString());
    monthlyVolumeBySamePlan = (monthly ?? []).map((m) => sumLogsVolume((m.logs_json ?? {}) as LogsJson));
  }

  // Weekly max duration (últimos 7 dias, excluindo hoje)
  const weekAgo = new Date();
  weekAgo.setUTCDate(weekAgo.getUTCDate() - 7);
  const { data: weekly } = await supabase
    .from("workout_completions")
    .select("duration_min")
    .eq("patient_id", patient.id)
    .neq("id", completion.id)
    .gte("completed_at", weekAgo.toISOString());
  const weeklyMaxDurationMin = Math.max(0, ...(weekly ?? []).map((w) => w.duration_min ?? 0));

  // Monta logsByExercise + totalVolume + exercises (pro heatmap)
  const logsByExercise: DetectorInput["todayCompletion"]["logsByExercise"] = {};
  const exercisesForHeatmap: CompletionExerciseLog[] = [];
  let totalVolumeKg = 0;
  let exercisesDoneCount = 0;

  for (const [planExId, sets] of Object.entries(logsJson)) {
    const pe = planExerciseMap.get(planExId);
    const exName = pe?.name ?? "Exercício";
    const lib = pe?.library_id ? libraryMap.get(pe.library_id) : null;
    const rawMuscles = lib?.primary_muscles ?? (lib?.muscle_group ? [lib.muscle_group] : []);

    const cleanSets = sets.map((s) => ({
      weightKg: s.weightKg ?? null,
      reps: s.reps ?? null,
    }));

    logsByExercise[planExId] = { exerciseName: exName, sets: cleanSets };
    exercisesForHeatmap.push({
      exerciseId: planExId,
      exerciseName: exName,
      primaryMuscles: resolveMany(rawMuscles),
      sets: cleanSets,
    });

    let exVol = 0;
    for (const s of cleanSets) {
      const w = s.weightKg ?? 0;
      const r = s.reps ?? 0;
      if (w > 0 && r > 0) exVol += w * r;
    }
    if (sets.length > 0) exercisesDoneCount++;
    totalVolumeKg += exVol;
  }

  const ageYears = patient.birth_date
    ? Math.floor((Date.now() - new Date(patient.birth_date).getTime()) / 31557600000)
    : 30;

  const hr = completion.hr_avg_bpm
    ? {
        avgBpm: completion.hr_avg_bpm,
        maxBpm: completion.hr_max_bpm ?? 0,
        z4Minutes: completion.z4_minutes ?? 0,
      }
    : null;

  const highlight: Highlight = detectHighlight({
    todayCompletion: {
      durationMin: completion.duration_min ?? 0,
      totalVolumeKg,
      planId: completion.plan_id,
      completedAt: new Date(completion.completed_at ?? completion.started_at ?? Date.now()),
      logsByExercise,
    },
    history: { bestByExercise, streakDaysIncludingToday: streak, monthlyVolumeBySamePlan, weeklyMaxDurationMin },
    hr,
    patientAgeYears: ageYears,
  });

  return NextResponse.json({
    durationMin: completion.duration_min ?? 0,
    totalVolumeKg,
    exercisesCount: exercisesDoneCount,
    exercises: exercisesForHeatmap,
    highlight,
    hr,
  });
}
