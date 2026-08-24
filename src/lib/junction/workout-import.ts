/**
 * Import passivo de workouts vindos do Junction (Apple Health, Garmin, etc).
 *
 * Cria um `workout_completions` row a partir de um payload `workouts.created`
 * + dispara notificação WhatsApp "quer compartilhar?". Idempotente por
 * (patient_id, started_at).
 */
import type { JunctionSupabaseClient } from "./database-extensions";
import type { JunctionWorkoutsData } from "./types";
import { normalizeProviderSlug, type WearableDataOrigin } from "@/lib/wearables/providers";

type ImportedFromWearable = Exclude<WearableDataOrigin, "wearable">

const WORKOUT_IMPORT_ORIGINS = new Set<ImportedFromWearable>([
  "apple_health",
  "health_connect",
  "samsung_health",
  "google_fit",
  "garmin",
  "fitbit",
  "polar",
  "whoop",
  "oura",
  "withings",
  "strava",
  "wahoo",
  "ultrahuman",
  "peloton",
  "zwift",
  "hammerhead",
  "suunto",
]);

function mapProvider(provider: string | undefined): ImportedFromWearable | null {
  const origin = normalizeProviderSlug(provider);
  return origin !== "wearable" && WORKOUT_IMPORT_ORIGINS.has(origin) ? origin : null;
}

/**
 * Estima minutos sustentados em Z4+ a partir de HR samples.
 *
 * Junction (HealthKit/Garmin) entrega samples em cadências variáveis: tipicamente
 * 1 amostra/seg durante workout ativo (Apple Watch), até 1 amostra/min em modo
 * background. Sem isso, contar samples sobre threshold inflaria 60× em treinos
 * de Apple Watch.
 *
 * Estratégia: deriva cadência média dos timestamps quando >2 samples disponíveis;
 * fallback de 1 sample/min se timestamps ausentes ou inválidos.
 */
function calcZ4Minutes(
  samples: Array<{ timestamp?: string; value: number }> | undefined,
  ageYears: number,
): number {
  if (!samples || samples.length === 0) return 0;
  const maxHr = 220 - ageYears;
  const threshold = 0.85 * maxHr;
  const aboveCount = samples.filter((s) => s.value >= threshold).length;
  if (aboveCount === 0) return 0;

  // Tenta derivar segundos/sample dos timestamps
  let secondsPerSample = 60; // fallback: 1 sample/min
  const firstTs = samples[0]?.timestamp;
  const lastTs = samples[samples.length - 1]?.timestamp;
  if (samples.length >= 2 && firstTs && lastTs) {
    const firstMs = Date.parse(firstTs);
    const lastMs = Date.parse(lastTs);
    if (!Number.isNaN(firstMs) && !Number.isNaN(lastMs) && lastMs > firstMs) {
      secondsPerSample = (lastMs - firstMs) / 1000 / (samples.length - 1);
    }
  }
  // Converte: aboveCount samples × secondsPerSample / 60 = minutos sustentados
  return Math.round((aboveCount * secondsPerSample) / 60);
}

export interface ImportResult {
  status: "imported" | "skipped" | "duplicate";
  completionId?: string;
  reason?: string;
}

export async function importWearableWorkout(
  supabase: JunctionSupabaseClient,
  patientId: string,
  patientBirthDate: string | null,
  payload: JunctionWorkoutsData,
): Promise<ImportResult> {
  if (!payload.start_time || !payload.end_time) {
    return { status: "skipped", reason: "missing_times" };
  }

  // Idempotência: já existe completion deste paciente com mesmo started_at?
  const { data: existing } = await supabase
    .from("workout_completions")
    .select("id")
    .eq("patient_id", patientId)
    .eq("started_at", payload.start_time)
    .maybeSingle();
  if (existing) return { status: "duplicate", completionId: existing.id };

  const ageYears = patientBirthDate
    ? Math.floor((Date.now() - new Date(patientBirthDate).getTime()) / 31557600000)
    : 30;

  const importedFrom = mapProvider(payload.source_provider);
  const durationMin = payload.duration_in_seconds
    ? Math.round(payload.duration_in_seconds / 60)
    : Math.max(
        1,
        Math.round(
          (new Date(payload.end_time).getTime() - new Date(payload.start_time).getTime()) / 60000,
        ),
      );

  const { data: inserted, error } = await supabase
    .from("workout_completions")
    .insert({
      patient_id: patientId,
      plan_id: null,
      title: payload.sport ?? payload.type ?? "Treino do relógio",
      date: payload.start_time.slice(0, 10),
      started_at: payload.start_time,
      completed_at: payload.end_time,
      duration_min: durationMin,
      logs_json: null,
      hr_avg_bpm: payload.heart_rate_avg ?? null,
      hr_max_bpm: payload.heart_rate_max ?? null,
      z4_minutes: calcZ4Minutes(payload.hr_samples, ageYears),
      imported_from_wearable: importedFrom,
    })
    .select("id")
    .single();

  if (error || !inserted) {
    return { status: "skipped", reason: `insert_error:${error?.message ?? "unknown"}` };
  }

  return { status: "imported", completionId: inserted.id };
}

/**
 * Dispara notificação WhatsApp "treino registrado pelo seu wearable, quer
 * compartilhar?" com link pra /treino/historico/{id}?share=1.
 *
 * Não bloqueia o webhook em caso de falha — só loga. Push notification real
 * fica pra spec futura.
 */
export async function dispatchShareNotification(
  supabase: JunctionSupabaseClient,
  patientId: string,
  completionId: string,
): Promise<void> {
  const { data: patient } = await supabase
    .from("patients")
    .select("profile_id")
    .eq("id", patientId)
    .maybeSingle();
  if (!patient?.profile_id) return;

  const { data: profile } = await supabase
    .from("profiles")
    .select("phone")
    .eq("id", patient.profile_id)
    .maybeSingle();
  if (!profile?.phone) return;

  const evolutionUrl = process.env.EVOLUTION_API_URL;
  const evolutionInstance = process.env.EVOLUTION_INSTANCE;
  const evolutionKey = process.env.EVOLUTION_API_KEY;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://apex.app";

  if (!evolutionUrl || !evolutionInstance || !evolutionKey) {
    console.warn("[share-notification] Evolution env vars missing — skipping notification");
    return;
  }

  const shareLink = `${siteUrl}/treino/historico/${completionId}?share=1`;
  const message = `Treino registrado pelo seu wearable.\n\nQuer compartilhar?\n${shareLink}`;

  try {
    const res = await fetch(`${evolutionUrl}/message/sendText/${evolutionInstance}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: evolutionKey },
      body: JSON.stringify({ number: profile.phone, text: message }),
    });
    if (!res.ok) {
      console.error("[share-notification] Evolution returned", res.status);
    }
  } catch (e) {
    console.error("[share-notification] send failed", e);
  }
}
