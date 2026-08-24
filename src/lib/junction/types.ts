/**
 * Tipos dos eventos de webhook do Junction (ex-Vital).
 *
 * Docs: https://docs.tryvital.io/api-reference/webhooks/events
 *
 * Os payloads do Junction são extensos. Aqui só tipamos o que efetivamente
 * consumimos. Campos não declarados são preservados como `unknown` no `data`
 * pra evitar acoplamento desnecessário.
 */

export type JunctionEventType =
  | "daily.data.body.created"
  | "daily.data.body.updated"
  | "daily.data.sleep.created"
  | "daily.data.sleep.updated"
  | "daily.data.workouts.created"
  | "daily.data.workouts.updated"
  | "daily.data.activity.created"
  | "daily.data.activity.updated"
  | "daily.data.heart_rate.created"
  | "daily.data.heart_rate.updated"
  | "daily.data.heartrate.created"
  | "daily.data.heartrate.updated"
  | "historical.data.body.created"
  | "historical.data.sleep.created"
  | "historical.data.workouts.created"
  | "historical.data.activity.created"
  | "historical.data.heart_rate.created"
  | "historical.data.heartrate.created";

export interface JunctionEventEnvelope {
  event_type: string;
  user_id: string;
  team_id?: string;
  data: unknown;
}

/**
 * Payload de eventos `*.body.*` — métricas corporais (peso, gordura, etc.).
 * O Junction normaliza unidades (kg, cm). `calendar_date` é a data do registro.
 */
export interface JunctionBodyData {
  user_id: string;
  source_provider?: string;
  calendar_date: string; // YYYY-MM-DD
  weight?: number | null; // kg
  fat?: number | null; // % (0–100)
  muscle_mass?: number | null; // kg
  visceral_fat?: number | null;
  recorded_at?: string; // ISO timestamp
}

/**
 * Payload de eventos `*.sleep.*` — sessões de sono.
 * `bedtime_start` e `bedtime_end` em ISO. A "data" do checkin é o dia em que o
 * usuário acordou (convenção dos wearables, alinhada com o display do Apple Health).
 */
export interface JunctionSleepData {
  user_id: string;
  source_provider?: string;
  bedtime_start: string; // ISO
  bedtime_end: string; // ISO
  duration?: number; // segundos
  total_sleep?: number; // segundos (deep + light + REM)
  awake?: number; // segundos
  sleep_score?: number | null;
  score?: number | null;
  recovery_score?: number | null;
  readiness_score?: number | null;
  resting_heart_rate?: number | null;
  heart_rate_resting?: number | null;
}

/**
 * Payload de eventos `*.workouts.*` — sessão de treino.
 * Detectamos presença pra setar `trained=true` em `daily_checkins` E, quando
 * tem `duration` ou `heart_rate_*`, criamos `workout_completion` passivo
 * (caminho "começou no relógio") com dados pro share card Strava-for-Gym.
 */
export interface JunctionWorkoutsData {
  user_id: string;
  source_provider?: string;
  start_time: string; // ISO
  end_time: string; // ISO
  type?: string;
  /** Em segundos (Junction). Opcional — se ausente, calculamos de start/end. */
  duration_in_seconds?: number;
  /** Sport / atividade legível (ex: "strength_training", "running"). */
  sport?: string;
  /** HR médio durante o workout (bpm). Opcional. */
  heart_rate_avg?: number;
  /** HR máximo durante o workout (bpm). Opcional. */
  heart_rate_max?: number;
  /** Samples HR ao longo do workout. Opcional. */
  hr_samples?: Array<{ timestamp: string; value: number }>;
}

/**
 * Payload de eventos `*.activity.*` — atividade diária agregada
 * (passos, calorias, distância). Capturado mas não persistido no MVP.
 */
export interface JunctionActivityData {
  user_id: string;
  source_provider?: string;
  calendar_date: string; // YYYY-MM-DD
  steps?: number;
  calories_total?: number;
  calories_active?: number;
  distance?: number;
  resting_heart_rate?: number;
  heart_rate_resting?: number;
  recovery_score?: number;
  sleep_score?: number;
}

/**
 * Payload de eventos `*.heart_rate.*` ou equivalentes diários.
 * Junction varia o shape por provider; mantemos os nomes comuns que chegam
 * de HealthKit, Garmin, Oura e WHOOP.
 */
export interface JunctionHeartRateData {
  user_id: string;
  source_provider?: string;
  calendar_date?: string; // YYYY-MM-DD
  date?: string; // YYYY-MM-DD
  resting_heart_rate?: number;
  heart_rate_resting?: number;
  resting_hr?: number;
  hr_rest?: number;
}
