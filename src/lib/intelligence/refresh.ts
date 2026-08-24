import type { SupabaseClient } from "@supabase/supabase-js";
import type { Json } from "@/types/database";
import { untyped, type UntypedSupabase } from "@/lib/supabase/untyped";
import { buildPatientIntelligenceSnapshot } from "./scoring";
import type { DailyPatientFact, PatientIntelligenceSnapshot } from "./types";

type DailyPatientFactRow = {
  patient_id: string;
  assigned_doctor_id: string | null;
  fact_date: string;
  checkin_done: boolean | null;
  trained: boolean | null;
  followed_plan: boolean | null;
  weight_kg: number | string | null;
  sleep_hours: number | string | null;
  sleep_score: number | string | null;
  recovery_score: number | string | null;
  resting_hr_bpm: number | string | null;
  steps: number | null;
  meals_completed: number | null;
  workouts_completed: number | null;
  workout_minutes: number | null;
  food_logs: number | null;
  connected_biometrics_count: number | null;
  connected_sleep_count: number | null;
};

export type IntelligenceRefreshResult = {
  ok: boolean;
  processedPatients: number;
  scoresUpserted: number;
  signalsUpserted: number;
  errors: Array<{ patientId?: string; message: string }>;
};

export async function refreshPatientIntelligence(
  supabase: SupabaseClient,
  opts: { today?: string; lookbackDays?: number; limitRows?: number } = {},
): Promise<IntelligenceRefreshResult> {
  const today = opts.today ?? new Date().toISOString().slice(0, 10);
  const lookbackDays = opts.lookbackDays ?? 45;
  const since = daysAgo(today, lookbackDays - 1);
  const db = untyped(supabase);

  const { data, error } = await db
    .from("analytics_daily_patient_facts")
    .select(
      [
        "patient_id",
        "assigned_doctor_id",
        "fact_date",
        "checkin_done",
        "trained",
        "followed_plan",
        "weight_kg",
        "sleep_hours",
        "sleep_score",
        "recovery_score",
        "resting_hr_bpm",
        "steps",
        "meals_completed",
        "workouts_completed",
        "workout_minutes",
        "food_logs",
        "connected_biometrics_count",
        "connected_sleep_count",
      ].join(", "),
    )
    .gte("fact_date", since)
    .lte("fact_date", today)
    .order("patient_id", { ascending: true })
    .order("fact_date", { ascending: true })
    .limit(opts.limitRows ?? 25000);

  if (error) {
    return {
      ok: false,
      processedPatients: 0,
      scoresUpserted: 0,
      signalsUpserted: 0,
      errors: [{ message: error.message }],
    };
  }

  const grouped = groupFacts(((data as DailyPatientFactRow[] | null) ?? []).map(mapFactRow));
  const result: IntelligenceRefreshResult = {
    ok: true,
    processedPatients: 0,
    scoresUpserted: 0,
    signalsUpserted: 0,
    errors: [],
  };

  for (const [patientId, facts] of grouped) {
    try {
      const snapshot = buildPatientIntelligenceSnapshot(facts, { today });
      if (!snapshot) continue;

      await persistSnapshot(db, snapshot);
      result.processedPatients++;
      result.scoresUpserted++;
      result.signalsUpserted += snapshot.safetySignals.length;
    } catch (err) {
      result.ok = false;
      result.errors.push({
        patientId,
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }

  await db.from("analytics_events").insert({
    event_name: "intelligence_refresh_completed",
    props_json: {
      processed_patients: result.processedPatients,
      scores_upserted: result.scoresUpserted,
      signals_upserted: result.signalsUpserted,
      errors: result.errors.length,
    } satisfies Json,
    source: "cron",
    context_json: { lookback_days: lookbackDays, since, today } satisfies Json,
  });

  return result;
}

async function persistSnapshot(
  supabase: UntypedSupabase,
  snapshot: PatientIntelligenceSnapshot,
): Promise<void> {
  const scorePayload = {
    patient_id: snapshot.patientId,
    score_date: snapshot.scoreDate,
    longevity_score: snapshot.longevityScore,
    consistency_score: snapshot.consistencyScore,
    recovery_score: snapshot.recoveryScore,
    data_completeness_score: snapshot.dataCompletenessScore,
    insight_level: snapshot.insightLevel,
    recommendation_key: snapshot.recommendationKey,
    drivers_json: snapshot.drivers,
    evidence_json: snapshot.evidence,
    calculated_at: new Date().toISOString(),
  };

  const { error: scoreError } = await supabase
    .from("apex_patient_scores")
    .upsert(scorePayload, { onConflict: "patient_id,score_date" });
  if (scoreError) throw new Error(`score upsert failed: ${scoreError.message}`);

  if (snapshot.safetySignals.length === 0) return;

  const signalsPayload = snapshot.safetySignals.map((signal) => ({
    patient_id: snapshot.patientId,
    doctor_id: snapshot.assignedDoctorId,
    source_table: "analytics_daily_patient_facts",
    source_date: snapshot.scoreDate,
    signal_key: signal.signalKey,
    severity: signal.severity,
    status: "open",
    confidence: signal.confidence,
    title: signal.title,
    summary: signal.summary,
    recommended_action: signal.recommendedAction,
    evidence_json: signal.evidence,
  }));

  const { error: signalsError } = await supabase
    .from("apex_safety_signals")
    .upsert(signalsPayload, { onConflict: "patient_id,signal_key,source_date" });
  if (signalsError) throw new Error(`signals upsert failed: ${signalsError.message}`);
}

function groupFacts(facts: DailyPatientFact[]) {
  const grouped = new Map<string, DailyPatientFact[]>();
  for (const fact of facts) {
    const list = grouped.get(fact.patientId) ?? [];
    list.push(fact);
    grouped.set(fact.patientId, list);
  }
  return grouped;
}

function mapFactRow(row: DailyPatientFactRow): DailyPatientFact {
  return {
    patientId: row.patient_id,
    assignedDoctorId: row.assigned_doctor_id,
    factDate: row.fact_date,
    checkinDone: Boolean(row.checkin_done),
    trained: Boolean(row.trained),
    followedPlan: Boolean(row.followed_plan),
    weightKg: num(row.weight_kg),
    sleepHours: num(row.sleep_hours),
    sleepScore: num(row.sleep_score),
    recoveryScore: num(row.recovery_score),
    restingHrBpm: num(row.resting_hr_bpm),
    steps: row.steps ?? null,
    mealsCompleted: row.meals_completed ?? 0,
    workoutsCompleted: row.workouts_completed ?? 0,
    workoutMinutes: row.workout_minutes ?? 0,
    foodLogs: row.food_logs ?? 0,
    connectedBiometricsCount: row.connected_biometrics_count ?? 0,
    connectedSleepCount: row.connected_sleep_count ?? 0,
  };
}

function num(value: number | string | null): number | null {
  if (value === null) return null;
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function daysAgo(today: string, days: number): string {
  const date = new Date(`${today}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}
