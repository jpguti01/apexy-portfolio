/**
 * Processador puro de eventos Junction.
 *
 * Recebe um envelope verificado + cliente Supabase e:
 *   1. Resolve `patient_id` via `patients.junction_user_id`.
 *   2. Roteia por `event_type` (body, sleep, workouts, activity, heart rate).
 *   3. Faz upsert idempotente em `daily_checkins` (chave `patient_id, date`).
 *
 * Toda a lógica fica aqui (pura), sem HTTP. O `route.ts` só chama esta função.
 */
import type {
  JunctionSupabaseClient,
  WebhookEventStatus,
} from "./database-extensions";
import type {
  JunctionActivityData,
  JunctionBodyData,
  JunctionEventEnvelope,
  JunctionHeartRateData,
  JunctionSleepData,
  JunctionWorkoutsData,
} from "./types";
import { importWearableWorkout, dispatchShareNotification } from "./workout-import";
import {
  normalizeProviderSlug,
  providerToCheckinSource,
  type CheckinWearableSource,
  type WearableDataOrigin,
} from "@/lib/wearables/providers";

export interface HandlerResult {
  status: WebhookEventStatus;
  patient_id?: string;
  error?: string;
  /** Motivo legível em casos `skipped` (unmapped_user, unknown_event, no_op). */
  reason?: string;
}

type CheckinSource = CheckinWearableSource;

export async function processJunctionEvent(
  envelope: JunctionEventEnvelope,
  supabase: JunctionSupabaseClient,
): Promise<HandlerResult> {
  const { data: patient, error: patientError } = await supabase
    .from("patients")
    .select("id, birth_date")
    .eq("junction_user_id", envelope.user_id)
    .maybeSingle();

  if (patientError) {
    return {
      status: "error",
      error: `patient_lookup_failed: ${patientError.message}`,
    };
  }

  if (!patient) {
    return { status: "skipped", reason: "unmapped_user" };
  }

  const handler = pickHandler(envelope.event_type);
  if (!handler) {
    return {
      status: "skipped",
      patient_id: patient.id,
      reason: `unknown_event:${envelope.event_type}`,
    };
  }

  try {
    const outcome = await handler(envelope.data, supabase, patient.id, patient.birth_date);
    return outcome.touched
      ? { status: "processed", patient_id: patient.id }
      : { status: "skipped", patient_id: patient.id, reason: outcome.reason ?? "no_op" };
  } catch (err) {
    return {
      status: "error",
      patient_id: patient.id,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

// ─── Routing ──────────────────────────────────────────────────────────────

interface SubHandlerOutcome {
  touched: boolean;
  reason?: string;
}

type SubHandler = (
  data: unknown,
  supabase: JunctionSupabaseClient,
  patientId: string,
  patientBirthDate: string | null,
) => Promise<SubHandlerOutcome>;

function pickHandler(eventType: string): SubHandler | null {
  if (eventType.endsWith(".body.created") || eventType.endsWith(".body.updated")) {
    return handleBody;
  }
  if (eventType.endsWith(".sleep.created") || eventType.endsWith(".sleep.updated")) {
    return handleSleep;
  }
  if (eventType.endsWith(".workouts.created") || eventType.endsWith(".workouts.updated")) {
    return handleWorkouts;
  }
  if (eventType.endsWith(".activity.created") || eventType.endsWith(".activity.updated")) {
    return handleActivity;
  }
  if (
    eventType.endsWith(".heart_rate.created") ||
    eventType.endsWith(".heart_rate.updated") ||
    eventType.endsWith(".heartrate.created") ||
    eventType.endsWith(".heartrate.updated")
  ) {
    return handleHeartRate;
  }
  return null;
}

// ─── Sub-handlers ─────────────────────────────────────────────────────────

const handleBody: SubHandler = async (raw, supabase, patientId) => {
  const data = raw as JunctionBodyData;
  if (!isString(data.calendar_date)) {
    return { touched: false, reason: "missing_calendar_date" };
  }

  const update: Partial<{ weight_kg: number }> = {};
  if (isFiniteNumber(data.weight)) {
    update.weight_kg = round2(data.weight);
  }
  if (Object.keys(update).length === 0) {
    return { touched: false, reason: "no_metrics" };
  }

  await upsertCheckin(supabase, {
    patient_id: patientId,
    date: data.calendar_date,
    ...sourceFields(data.source_provider),
    ...update,
  });
  return { touched: true };
};

const handleSleep: SubHandler = async (raw, supabase, patientId) => {
  const data = raw as JunctionSleepData;
  if (!isString(data.bedtime_end)) {
    return { touched: false, reason: "missing_bedtime_end" };
  }

  // Convenção: o sono é atribuído à data em que o usuário acordou.
  const wakeDate = data.bedtime_end.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(wakeDate)) {
    return { touched: false, reason: "malformed_bedtime_end" };
  }

  // Preferimos `total_sleep` (deep+light+REM); cai pra `duration` se ausente.
  const seconds = isFiniteNumber(data.total_sleep)
    ? data.total_sleep
    : isFiniteNumber(data.duration)
      ? data.duration
      : null;
  if (seconds == null || seconds <= 0) {
    return { touched: false, reason: "no_sleep_duration" };
  }

  const update: CheckinUpsert = {
    patient_id: patientId,
    date: wakeDate,
    ...sourceFields(data.source_provider),
    sleep_hours: round2(seconds / 3600),
  };
  const sleepScore = firstScore(data.sleep_score, data.score);
  if (sleepScore !== null) update.sleep_score = sleepScore;
  const recoveryScore = firstScore(data.recovery_score, data.readiness_score);
  if (recoveryScore !== null) update.recovery_score = recoveryScore;
  const restingHr = firstInt(data.resting_heart_rate, data.heart_rate_resting);
  if (restingHr !== null) update.hr_rest_bpm = restingHr;

  await upsertCheckin(supabase, update);
  return { touched: true };
};

const handleWorkouts: SubHandler = async (raw, supabase, patientId, patientBirthDate) => {
  const data = raw as JunctionWorkoutsData;
  if (!isString(data.start_time)) {
    return { touched: false, reason: "missing_start_time" };
  }
  const date = data.start_time.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { touched: false, reason: "malformed_start_time" };
  }

  await upsertCheckin(supabase, {
    patient_id: patientId,
    date,
    ...sourceFields(data.source_provider),
    trained: true,
  });

  // Import passivo pro share card (caminho "começou no relógio").
  // Defensive: erro aqui não derruba o webhook nem o daily_checkin acima.
  if (isString(data.end_time)) {
    try {
      const importResult = await importWearableWorkout(supabase, patientId, patientBirthDate, data);
      if (importResult.status === "imported" && importResult.completionId) {
        // Fire-and-forget — notificação não bloqueia webhook
        void dispatchShareNotification(supabase, patientId, importResult.completionId);
      }
    } catch (err) {
      console.warn("[junction] workout_import failed (non-fatal)", err);
    }
  }

  return { touched: true };
};

/**
 * Activity persiste as métricas que já existem no check-in diário.
 * Calorias e distância continuam fora até termos colunas/visualização dedicadas.
 */
const handleActivity: SubHandler = async (raw, supabase, patientId) => {
  const data = raw as JunctionActivityData;
  if (!isString(data.calendar_date)) {
    return { touched: false, reason: "missing_calendar_date" };
  }
  const update: CheckinUpsert = {
    patient_id: patientId,
    date: data.calendar_date,
    ...sourceFields(data.source_provider),
  };

  const steps = firstNonNegativeInt(data.steps);
  if (steps !== null) update.steps = steps;
  const restingHr = firstInt(data.resting_heart_rate, data.heart_rate_resting);
  if (restingHr !== null) update.hr_rest_bpm = restingHr;
  const recoveryScore = firstScore(data.recovery_score);
  if (recoveryScore !== null) update.recovery_score = recoveryScore;
  const sleepScore = firstScore(data.sleep_score);
  if (sleepScore !== null) update.sleep_score = sleepScore;

  if (!hasMetric(update)) {
    return { touched: false, reason: "no_activity_metrics" };
  }

  await upsertCheckin(supabase, update);
  return { touched: true };
};

const handleHeartRate: SubHandler = async (raw, supabase, patientId) => {
  const data = raw as JunctionHeartRateData;
  const date = data.calendar_date ?? data.date;
  if (!isString(date) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { touched: false, reason: "missing_calendar_date" };
  }

  const restingHr = firstInt(
    data.resting_heart_rate,
    data.heart_rate_resting,
    data.resting_hr,
    data.hr_rest,
  );
  if (restingHr === null) {
    return { touched: false, reason: "no_heart_rate_metrics" };
  }

  await upsertCheckin(supabase, {
    patient_id: patientId,
    date,
    ...sourceFields(data.source_provider),
    hr_rest_bpm: restingHr,
  });
  return { touched: true };
};

// ─── Helpers ──────────────────────────────────────────────────────────────

interface CheckinUpsert {
  patient_id: string;
  date: string;
  source: CheckinSource;
  data_origin?: WearableDataOrigin;
  weight_kg?: number;
  sleep_hours?: number;
  sleep_score?: number;
  hr_rest_bpm?: number;
  recovery_score?: number;
  steps?: number;
  trained?: boolean;
}

async function upsertCheckin(
  supabase: JunctionSupabaseClient,
  row: CheckinUpsert,
): Promise<void> {
  const { error } = await supabase
    .from("daily_checkins")
    .upsert(row, { onConflict: "patient_id,date" });
  if (error) {
    throw new Error(`daily_checkins_upsert_failed: ${error.message}`);
  }
}

export function providerToSource(provider: string | undefined | null): CheckinSource {
  return providerToCheckinSource(provider);
}

function sourceFields(provider: string | undefined | null): Pick<CheckinUpsert, "source" | "data_origin"> {
  return {
    source: providerToCheckinSource(provider),
    data_origin: normalizeProviderSlug(provider),
  };
}

function isString(v: unknown): v is string {
  return typeof v === "string" && v.length > 0;
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function firstInt(...values: unknown[]): number | null {
  for (const value of values) {
    if (!isFiniteNumber(value)) continue;
    const rounded = Math.round(value);
    if (rounded > 0) return rounded;
  }
  return null;
}

function firstNonNegativeInt(...values: unknown[]): number | null {
  for (const value of values) {
    if (!isFiniteNumber(value)) continue;
    const rounded = Math.round(value);
    if (rounded >= 0) return rounded;
  }
  return null;
}

function firstScore(...values: unknown[]): number | null {
  for (const value of values) {
    if (!isFiniteNumber(value)) continue;
    const rounded = Math.round(value);
    if (rounded >= 0 && rounded <= 100) return rounded;
  }
  return null;
}

function hasMetric(row: CheckinUpsert): boolean {
  return (
    row.weight_kg !== undefined ||
    row.sleep_hours !== undefined ||
    row.sleep_score !== undefined ||
    row.hr_rest_bpm !== undefined ||
    row.recovery_score !== undefined ||
    row.steps !== undefined ||
    row.trained !== undefined
  );
}
