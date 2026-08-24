import type { Json } from "@/types/database";
import type { ConnectAuthContext } from "./auth";
import { normalizeProviderSlug } from "@/lib/wearables/providers";

export interface ActivityInput {
  external_id?: string | null;
  kind: "workout" | "run" | "ride" | "walk" | "swim" | "strength" | "mobility" | "sport" | "other";
  title?: string | null;
  source_name?: string | null;
  occurred_at: string;
  started_at?: string | null;
  completed_at?: string | null;
  duration_seconds?: number | null;
  distance_meters?: number | null;
  calories_kcal?: number | null;
  steps?: number | null;
  heart_rate_avg_bpm?: number | null;
  heart_rate_max_bpm?: number | null;
  elevation_gain_meters?: number | null;
  privacy?: "private" | "specialist" | "followers" | "public";
  raw_payload?: Record<string, unknown>;
}

export interface BiometricInput {
  external_id?: string | null;
  metric:
    | "weight_kg"
    | "body_fat_percent"
    | "resting_hr_bpm"
    | "hrv_ms"
    | "steps"
    | "glucose_mg_dl"
    | "blood_pressure_systolic"
    | "blood_pressure_diastolic"
    | "recovery_score"
    | "readiness_score"
    | "custom";
  value: number;
  unit?: string | null;
  recorded_at: string;
  source_name?: string | null;
  raw_payload?: Record<string, unknown>;
}

export interface SleepInput {
  external_id?: string | null;
  sleep_start: string;
  sleep_end: string;
  duration_seconds?: number | null;
  sleep_score?: number | null;
  recovery_score?: number | null;
  resting_hr_bpm?: number | null;
  hrv_ms?: number | null;
  source_name?: string | null;
  raw_payload?: Record<string, unknown>;
}

export async function ingestActivity(ctx: ConnectAuthContext, input: ActivityInput) {
  const dataOrigin = normalizeProviderSlug(input.source_name ?? ctx.app.name);
  const row = {
    app_id: ctx.app.id,
    patient_id: ctx.patientId,
    external_id: input.external_id ?? null,
    kind: input.kind,
    title: input.title ?? defaultActivityTitle(input.kind),
    source_name: input.source_name ?? ctx.app.name,
    occurred_at: input.occurred_at,
    started_at: input.started_at ?? input.occurred_at,
    completed_at: input.completed_at ?? null,
    duration_seconds: input.duration_seconds ?? null,
    distance_meters: input.distance_meters ?? null,
    calories_kcal: input.calories_kcal ?? null,
    steps: input.steps ?? null,
    heart_rate_avg_bpm: input.heart_rate_avg_bpm ?? null,
    heart_rate_max_bpm: input.heart_rate_max_bpm ?? null,
    elevation_gain_meters: input.elevation_gain_meters ?? null,
    privacy: input.privacy ?? "private",
    raw_payload: (input.raw_payload ?? {}) as Json,
  };

  const query = ctx.admin
    .from("connect_activity_records")
    .upsert(row, input.external_id ? { onConflict: "app_id,patient_id,external_id" } : undefined)
    .select("id")
    .single();

  const { data, error } = await query;
  if (error) throw new Error(`connect_activity_upsert_failed: ${error.message}`);

  const occurredDate = input.occurred_at.slice(0, 10);
  await ctx.admin.from("daily_checkins").upsert(
    {
      patient_id: ctx.patientId,
      date: occurredDate,
      source: "api",
      data_origin: dataOrigin,
      trained: activityCountsAsTraining(input.kind),
      ...(typeof input.steps === "number" ? { steps: Math.round(input.steps) } : {}),
    },
    { onConflict: "patient_id,date" },
  );

  if (activityCountsAsTraining(input.kind)) {
    await ctx.admin.from("workout_completions").insert({
      patient_id: ctx.patientId,
      title: input.title ?? defaultActivityTitle(input.kind),
      duration_min: input.duration_seconds != null ? Math.round(input.duration_seconds / 60) : null,
      started_at: input.started_at ?? input.occurred_at,
      completed_at: input.completed_at ?? input.occurred_at,
      hr_avg_bpm: input.heart_rate_avg_bpm != null ? Math.round(input.heart_rate_avg_bpm) : null,
      hr_max_bpm: input.heart_rate_max_bpm != null ? Math.round(input.heart_rate_max_bpm) : null,
      notes: `Importado via Apexy Connect (${ctx.app.name})`,
      logs_json: {
        connect_activity_id: data?.id,
        external_id: input.external_id ?? null,
        source_name: input.source_name ?? ctx.app.name,
      } as Json,
    });
  }

  return { id: data?.id as string };
}

export async function ingestBiometric(ctx: ConnectAuthContext, input: BiometricInput) {
  const dataOrigin = normalizeProviderSlug(input.source_name ?? ctx.app.name);
  const { data, error } = await ctx.admin
    .from("connect_biometric_records")
    .upsert(
      {
        app_id: ctx.app.id,
        patient_id: ctx.patientId,
        external_id: input.external_id ?? null,
        metric: input.metric,
        value: input.value,
        unit: input.unit ?? null,
        recorded_at: input.recorded_at,
        source_name: input.source_name ?? ctx.app.name,
        raw_payload: (input.raw_payload ?? {}) as Json,
      },
      input.external_id ? { onConflict: "app_id,patient_id,metric,external_id" } : undefined,
    )
    .select("id")
    .single();

  if (error) throw new Error(`connect_biometric_upsert_failed: ${error.message}`);

  const date = input.recorded_at.slice(0, 10);
  const checkinUpdate: Record<string, unknown> = {
    patient_id: ctx.patientId,
    date,
    source: "api",
    data_origin: dataOrigin,
  };
  if (input.metric === "weight_kg") checkinUpdate.weight_kg = input.value;
  if (input.metric === "steps") checkinUpdate.steps = Math.round(input.value);
  if (input.metric === "resting_hr_bpm") checkinUpdate.hr_rest_bpm = Math.round(input.value);
  if (input.metric === "recovery_score" || input.metric === "readiness_score") {
    checkinUpdate.recovery_score = Math.round(input.value);
  }

  if (Object.keys(checkinUpdate).length > 3) {
    await ctx.admin.from("daily_checkins").upsert(checkinUpdate, { onConflict: "patient_id,date" });
  }

  return { id: data?.id as string };
}

export async function ingestSleep(ctx: ConnectAuthContext, input: SleepInput) {
  const dataOrigin = normalizeProviderSlug(input.source_name ?? ctx.app.name);
  const { data, error } = await ctx.admin
    .from("connect_sleep_records")
    .upsert(
      {
        app_id: ctx.app.id,
        patient_id: ctx.patientId,
        external_id: input.external_id ?? null,
        sleep_start: input.sleep_start,
        sleep_end: input.sleep_end,
        duration_seconds: input.duration_seconds ?? null,
        sleep_score: input.sleep_score != null ? Math.round(input.sleep_score) : null,
        recovery_score: input.recovery_score != null ? Math.round(input.recovery_score) : null,
        resting_hr_bpm: input.resting_hr_bpm != null ? Math.round(input.resting_hr_bpm) : null,
        hrv_ms: input.hrv_ms ?? null,
        source_name: input.source_name ?? ctx.app.name,
        raw_payload: (input.raw_payload ?? {}) as Json,
      },
      input.external_id ? { onConflict: "app_id,patient_id,external_id" } : undefined,
    )
    .select("id")
    .single();

  if (error) throw new Error(`connect_sleep_upsert_failed: ${error.message}`);

  const date = input.sleep_end.slice(0, 10);
  await ctx.admin.from("daily_checkins").upsert(
    {
      patient_id: ctx.patientId,
      date,
      source: "api",
      data_origin: dataOrigin,
      ...(input.duration_seconds != null ? { sleep_hours: Math.round((input.duration_seconds / 3600) * 100) / 100 } : {}),
      ...(input.sleep_score != null ? { sleep_score: Math.round(input.sleep_score) } : {}),
      ...(input.recovery_score != null ? { recovery_score: Math.round(input.recovery_score) } : {}),
      ...(input.resting_hr_bpm != null ? { hr_rest_bpm: Math.round(input.resting_hr_bpm) } : {}),
    },
    { onConflict: "patient_id,date" },
  );

  return { id: data?.id as string };
}

function defaultActivityTitle(kind: ActivityInput["kind"]): string {
  const labels: Record<ActivityInput["kind"], string> = {
    workout: "Treino",
    run: "Corrida",
    ride: "Pedalada",
    walk: "Caminhada",
    swim: "Natacao",
    strength: "Musculacao",
    mobility: "Mobilidade",
    sport: "Esporte",
    other: "Atividade",
  };
  return labels[kind];
}

function activityCountsAsTraining(kind: ActivityInput["kind"]): boolean {
  return kind !== "other";
}
