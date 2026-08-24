import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRoleApi } from "@/lib/auth/require";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { untyped } from "@/lib/supabase/untyped";
import type { Json } from "@/types/database";
import { normalizeProviderSlug, providerToCheckinSource } from "@/lib/wearables/providers";

export const dynamic = "force-dynamic";

const ProviderSchema = z.enum(["apple_health", "apple_healthkit", "healthkit", "health_connect", "google_health_connect"]);

const BiometricSchema = z.object({
  externalId: z.string().trim().max(200).optional().nullable(),
  metric: z.enum([
    "weight_kg",
    "body_fat_percent",
    "resting_hr_bpm",
    "hrv_ms",
    "steps",
    "glucose_mg_dl",
    "blood_pressure_systolic",
    "blood_pressure_diastolic",
    "recovery_score",
    "readiness_score",
  ]),
  value: z.number().finite(),
  unit: z.string().trim().max(32).optional().nullable(),
  recordedAt: z.string().datetime(),
});

const SleepSchema = z.object({
  externalId: z.string().trim().max(200).optional().nullable(),
  sleepStart: z.string().datetime(),
  sleepEnd: z.string().datetime(),
  durationSeconds: z.number().int().min(0).max(7 * 24 * 3600).optional().nullable(),
  sleepScore: z.number().int().min(0).max(100).optional().nullable(),
  recoveryScore: z.number().int().min(0).max(100).optional().nullable(),
  restingHrBpm: z.number().int().min(20).max(240).optional().nullable(),
  hrvMs: z.number().min(0).max(1000).optional().nullable(),
});

const WorkoutSchema = z.object({
  externalId: z.string().trim().max(200).optional().nullable(),
  kind: z.enum(["workout", "run", "ride", "walk", "swim", "strength", "mobility", "sport", "other"]).default("workout"),
  title: z.string().trim().max(160).optional().nullable(),
  occurredAt: z.string().datetime(),
  startedAt: z.string().datetime().optional().nullable(),
  completedAt: z.string().datetime().optional().nullable(),
  durationSeconds: z.number().int().min(0).max(7 * 24 * 3600).optional().nullable(),
  caloriesKcal: z.number().min(0).max(100_000).optional().nullable(),
  steps: z.number().int().min(0).max(500_000).optional().nullable(),
  distanceMeters: z.number().min(0).max(1_000_000).optional().nullable(),
  heartRateAvgBpm: z.number().int().min(20).max(240).optional().nullable(),
  heartRateMaxBpm: z.number().int().min(20).max(260).optional().nullable(),
  z4Minutes: z.number().int().min(0).max(24 * 60).optional().nullable(),
});

const BodySchema = z.object({
  provider: ProviderSchema,
  device: z.object({
    platform: z.enum(["ios", "android"]),
    appVersion: z.string().trim().max(80).optional().nullable(),
    model: z.string().trim().max(120).optional().nullable(),
  }),
  syncWindow: z.object({
    startedAt: z.string().datetime(),
    endedAt: z.string().datetime(),
  }),
  daily: z.object({
    date: z.string().date(),
    weightKg: z.number().min(20).max(400).optional().nullable(),
    sleepHours: z.number().min(0).max(24).optional().nullable(),
    sleepScore: z.number().int().min(0).max(100).optional().nullable(),
    hrRestBpm: z.number().int().min(20).max(240).optional().nullable(),
    recoveryScore: z.number().int().min(0).max(100).optional().nullable(),
    steps: z.number().int().min(0).max(500_000).optional().nullable(),
    trained: z.boolean().optional().nullable(),
  }).optional().nullable(),
  biometrics: z.array(BiometricSchema).max(250).default([]),
  sleep: z.array(SleepSchema).max(60).default([]),
  workouts: z.array(WorkoutSchema).max(120).default([]),
});

type SyncResult = {
  daily_checkin: boolean;
  biometrics: number;
  sleep: number;
  workouts: number;
  achievements_checked: boolean;
};

export async function POST(request: Request) {
  const auth = await requireRoleApi(["patient"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.status === 401 ? "unauthorized" : "forbidden" }, { status: auth.status });
  }

  const rawBody = await request.text();
  const parsed = BodySchema.safeParse(safeJsonParse(rawBody));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_payload", details: parsed.error.issues }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: patient } = await supabase
    .from("patients")
    .select("id")
    .eq("profile_id", auth.ctx.profile.id)
    .maybeSingle();

  if (!patient) {
    return NextResponse.json({ error: "patient_profile_required" }, { status: 404 });
  }

  const admin = createAdminClient();
  const db = untyped(admin);
  const provider = normalizeProviderSlug(parsed.data.provider);
  const checkinSource = providerToCheckinSource(provider);
  const sourceName = provider === "apple_health" ? "Apple HealthKit" : "Google Health Connect";
  const dailyByDate = new Map<string, Record<string, string | number | boolean | null>>();
  const result: SyncResult = {
    daily_checkin: false,
    biometrics: 0,
    sleep: 0,
    workouts: 0,
    achievements_checked: false,
  };

  if (parsed.data.daily) {
    mergeDaily(dailyByDate, parsed.data.daily.date, {
      ...(parsed.data.daily.weightKg != null ? { weight_kg: parsed.data.daily.weightKg } : {}),
      ...(parsed.data.daily.sleepHours != null ? { sleep_hours: parsed.data.daily.sleepHours } : {}),
      ...(parsed.data.daily.sleepScore != null ? { sleep_score: parsed.data.daily.sleepScore } : {}),
      ...(parsed.data.daily.hrRestBpm != null ? { hr_rest_bpm: parsed.data.daily.hrRestBpm } : {}),
      ...(parsed.data.daily.recoveryScore != null ? { recovery_score: parsed.data.daily.recoveryScore } : {}),
      ...(parsed.data.daily.steps != null ? { steps: parsed.data.daily.steps } : {}),
      ...(parsed.data.daily.trained != null ? { trained: parsed.data.daily.trained } : {}),
    });
  }

  if (parsed.data.biometrics.length > 0) {
    for (const item of parsed.data.biometrics) {
      const externalId = item.externalId ?? mobileExternalId("bio", provider, item.metric, item.recordedAt);
      const error = await upsertFirstPartyBiometric(db, {
        patient_id: patient.id,
        external_id: externalId,
        metric: item.metric,
        value: item.value,
        unit: item.unit ?? null,
        recorded_at: item.recordedAt,
        source_name: sourceName,
        raw_payload: {
          provider,
          device: parsed.data.device,
        } satisfies Json,
      });
      if (error) {
        await auditMobileSync(db, auth.ctx.profile.id, patient.id, "failed", parsed.data.provider, rawBody, error);
        return NextResponse.json({ error: "biometrics_sync_failed", detail: error }, { status: 500 });
      }
      mergeDailyFromBiometric(dailyByDate, item);
      result.biometrics += 1;
    }
  }

  if (parsed.data.sleep.length > 0) {
    for (const item of parsed.data.sleep) {
      const externalId = item.externalId ?? mobileExternalId("sleep", provider, item.sleepStart, item.sleepEnd);
      const error = await upsertFirstPartySleep(db, {
        patient_id: patient.id,
        external_id: externalId,
        sleep_start: item.sleepStart,
        sleep_end: item.sleepEnd,
        duration_seconds: item.durationSeconds ?? null,
        sleep_score: item.sleepScore ?? null,
        recovery_score: item.recoveryScore ?? null,
        resting_hr_bpm: item.restingHrBpm ?? null,
        hrv_ms: item.hrvMs ?? null,
        source_name: sourceName,
        raw_payload: {
          provider,
          device: parsed.data.device,
        } satisfies Json,
      });
      if (error) {
        await auditMobileSync(db, auth.ctx.profile.id, patient.id, "failed", parsed.data.provider, rawBody, error);
        return NextResponse.json({ error: "sleep_sync_failed", detail: error }, { status: 500 });
      }
      mergeDailyFromSleep(dailyByDate, item);
      result.sleep += 1;
    }
  }

  if (parsed.data.workouts.length > 0) {
    for (const workout of parsed.data.workouts) {
      const startedAt = workout.startedAt ?? workout.occurredAt;
      const completedAt = workout.completedAt ?? workout.occurredAt;
      const date = completedAt.slice(0, 10);
      const externalId = workout.externalId ?? mobileExternalId("workout", provider, workout.kind, startedAt);

      const { data: existing } = await db
        .from("workout_completions")
        .select("id")
        .eq("patient_id", patient.id)
        .contains("logs_json", { mobile_health_external_id: externalId })
        .limit(1);

      if (existing?.length) continue;

      const { error } = await admin.from("workout_completions").insert({
        patient_id: patient.id,
        title: workout.title ?? defaultWorkoutTitle(workout.kind),
        duration_min: workout.durationSeconds != null ? Math.round(workout.durationSeconds / 60) : null,
        date,
        started_at: startedAt,
        completed_at: completedAt,
        hr_avg_bpm: workout.heartRateAvgBpm ?? null,
        hr_max_bpm: workout.heartRateMaxBpm ?? null,
        z4_minutes: workout.z4Minutes ?? null,
        imported_from_wearable: provider === "health_connect" ? "health_connect" : "apple_health",
        notes: `Importado via ${sourceName}`,
        logs_json: {
          mobile_health_external_id: externalId,
          provider,
          source: "apexy_mobile_health_sync",
          kind: workout.kind,
          calories_kcal: workout.caloriesKcal ?? null,
          steps: workout.steps ?? null,
          distance_meters: workout.distanceMeters ?? null,
          device: parsed.data.device,
        } satisfies Json,
      });
      if (error) {
        await auditMobileSync(db, auth.ctx.profile.id, patient.id, "failed", parsed.data.provider, rawBody, error.message);
        return NextResponse.json({ error: "workouts_sync_failed", detail: error.message }, { status: 500 });
      }
      result.workouts += 1;
      mergeDaily(dailyByDate, date, {
        trained: workout.kind !== "other",
        ...(workout.steps != null ? { steps: workout.steps } : {}),
      });
    }
  }

  if (dailyByDate.size > 0) {
    const rows = [...dailyByDate.entries()].map(([date, values]) => ({
      patient_id: patient.id,
      date,
      source: checkinSource,
      data_origin: provider,
      ...values,
    }));
    const { error } = await admin.from("daily_checkins").upsert(rows, { onConflict: "patient_id,date" });
    if (error) {
      await auditMobileSync(db, auth.ctx.profile.id, patient.id, "failed", parsed.data.provider, rawBody, error.message);
      return NextResponse.json({ error: "daily_checkin_sync_failed", detail: error.message }, { status: 500 });
    }
    result.daily_checkin = true;
  }

  await auditMobileSync(db, auth.ctx.profile.id, patient.id, "ok", parsed.data.provider, rawBody, null, result);

  try {
    const { checkAchievements } = await import("@/lib/achievements/check");
    await checkAchievements(admin, patient.id, ["wearables", "health_data"]);
    result.achievements_checked = true;
  } catch (error) {
    console.error("[mobile/health/sync] achievement check failed", error);
  }

  return NextResponse.json({ ok: true, provider, result });
}

function mobileExternalId(...parts: Array<string | number | null | undefined>): string {
  return `mobile:${parts.filter(Boolean).join(":")}`;
}

function safeJsonParse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function mergeDaily(
  map: Map<string, Record<string, string | number | boolean | null>>,
  date: string,
  values: Record<string, string | number | boolean | null | undefined>,
) {
  const current = map.get(date) ?? {};
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined) current[key] = value;
  }
  map.set(date, current);
}

function mergeDailyFromBiometric(map: Map<string, Record<string, string | number | boolean | null>>, item: z.infer<typeof BiometricSchema>) {
  const date = item.recordedAt.slice(0, 10);
  if (item.metric === "weight_kg") mergeDaily(map, date, { weight_kg: item.value });
  if (item.metric === "steps") mergeDaily(map, date, { steps: Math.round(item.value) });
  if (item.metric === "resting_hr_bpm") mergeDaily(map, date, { hr_rest_bpm: Math.round(item.value) });
  if (item.metric === "recovery_score" || item.metric === "readiness_score") {
    mergeDaily(map, date, { recovery_score: Math.round(item.value) });
  }
}

function mergeDailyFromSleep(map: Map<string, Record<string, string | number | boolean | null>>, item: z.infer<typeof SleepSchema>) {
  const date = item.sleepEnd.slice(0, 10);
  mergeDaily(map, date, {
    ...(item.durationSeconds != null ? { sleep_hours: Math.round((item.durationSeconds / 3600) * 100) / 100 } : {}),
    ...(item.sleepScore != null ? { sleep_score: item.sleepScore } : {}),
    ...(item.recoveryScore != null ? { recovery_score: item.recoveryScore } : {}),
    ...(item.restingHrBpm != null ? { hr_rest_bpm: item.restingHrBpm } : {}),
  });
}

async function upsertFirstPartyBiometric(
  db: ReturnType<typeof untyped>,
  row: Record<string, unknown>,
): Promise<string | null> {
  const { data: existing, error: selectError } = await db
    .from("connect_biometric_records")
    .select("id")
    .is("app_id", null)
    .eq("patient_id", row.patient_id)
    .eq("metric", row.metric)
    .eq("external_id", row.external_id)
    .maybeSingle();

  if (selectError) return selectError.message;

  if (existing?.id) {
    const { error } = await db
      .from("connect_biometric_records")
      .update(row)
      .eq("id", existing.id);
    return error?.message ?? null;
  }

  const { error } = await db.from("connect_biometric_records").insert({ app_id: null, ...row });
  return error?.message ?? null;
}

async function upsertFirstPartySleep(
  db: ReturnType<typeof untyped>,
  row: Record<string, unknown>,
): Promise<string | null> {
  const { data: existing, error: selectError } = await db
    .from("connect_sleep_records")
    .select("id")
    .is("app_id", null)
    .eq("patient_id", row.patient_id)
    .eq("external_id", row.external_id)
    .maybeSingle();

  if (selectError) return selectError.message;

  if (existing?.id) {
    const { error } = await db
      .from("connect_sleep_records")
      .update(row)
      .eq("id", existing.id);
    return error?.message ?? null;
  }

  const { error } = await db.from("connect_sleep_records").insert({ app_id: null, ...row });
  return error?.message ?? null;
}

function defaultWorkoutTitle(kind: z.infer<typeof WorkoutSchema>["kind"]): string {
  const labels: Record<z.infer<typeof WorkoutSchema>["kind"], string> = {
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

async function auditMobileSync(
  db: ReturnType<typeof untyped>,
  profileId: string,
  patientId: string,
  status: "ok" | "failed",
  provider: string,
  rawBody: string,
  error: string | null,
  result?: SyncResult,
) {
  await db.from("apex_audit").insert({
    profile_id: profileId,
    patient_id: patientId,
    role: "patient",
    scope: "mobile",
    tool_name: "mobile_health_sync",
    success: status === "ok",
    result_text: error ?? "mobile_health_sync_accepted",
    entity_type: "patient",
    entity_id: patientId,
    tool_input: {
      provider,
      payload_bytes: rawBody.length,
      result: result ?? null,
    } satisfies Json,
  });
}
