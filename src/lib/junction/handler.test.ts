import { beforeEach, describe, expect, it } from "vitest";
import type { JunctionSupabaseClient } from "./database-extensions";
import { processJunctionEvent, providerToSource } from "./handler";
import type { JunctionEventEnvelope } from "./types";

interface UpsertCall {
  row: Record<string, unknown>;
  options?: Record<string, unknown>;
}

interface MockOptions {
  /** `null` simula paciente não-mapeado. Default: `{ id: "pat-1", birth_date: "1990-01-01" }`. */
  patient?: { id: string; birth_date?: string | null } | null;
  patientLookupError?: { message: string } | null;
  upsertError?: { message: string } | null;
}

function mockSupabase(opts: MockOptions = {}) {
  const upserts: UpsertCall[] = [];
  const inserts: Array<Record<string, unknown>> = [];
  const patient =
    opts.patient === undefined
      ? { id: "pat-1", birth_date: "1990-01-01" }
      : opts.patient;

  const builders = {
    patients: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: patient,
            error: opts.patientLookupError ?? null,
          }),
        }),
      }),
    }),
    daily_checkins: () => ({
      upsert: (row: Record<string, unknown>, options?: Record<string, unknown>) => {
        upserts.push({ row, options });
        return Promise.resolve({ error: opts.upsertError ?? null });
      },
    }),
    // Stub pro workout_completions: select sempre vazio (sem duplicata),
    // insert grava em `inserts` e devolve { id: "wc-stub" }.
    workout_completions: () => ({
      select: () => ({
        eq: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: null, error: null }),
          }),
        }),
      }),
      insert: (row: Record<string, unknown>) => {
        inserts.push(row);
        return {
          select: () => ({
            single: async () => ({ data: { id: "wc-stub" }, error: null }),
          }),
        };
      },
    }),
  };

  const client = {
    from: (table: string) => {
      const b = builders[table as keyof typeof builders];
      if (!b) throw new Error(`mockSupabase: unhandled table ${table}`);
      return b();
    },
  } as unknown as JunctionSupabaseClient;

  return { client, upserts, inserts };
}

function envelope(eventType: string, data: unknown, userId = "junc-user-1"): JunctionEventEnvelope {
  return { event_type: eventType, user_id: userId, data };
}

// ─── providerToSource mapping ──────────────────────────────────────────────

describe("providerToSource", () => {
  it("apple → apple_health", () => {
    expect(providerToSource("apple_health_kit")).toBe("apple_health");
    expect(providerToSource("Apple")).toBe("apple_health");
  });
  it("google/health_connect → google_fit", () => {
    expect(providerToSource("google_fit")).toBe("google_fit");
    expect(providerToSource("health_connect")).toBe("google_fit");
    expect(providerToSource("samsung_health")).toBe("google_fit");
  });
  it("garmin/oura/whoop → wearable", () => {
    expect(providerToSource("garmin")).toBe("wearable");
    expect(providerToSource("oura")).toBe("wearable");
    expect(providerToSource("whoop")).toBe("wearable");
  });
  it("undefined → wearable", () => {
    expect(providerToSource(undefined)).toBe("wearable");
    expect(providerToSource(null)).toBe("wearable");
  });
});

// ─── Patient resolution ────────────────────────────────────────────────────

describe("processJunctionEvent — patient resolution", () => {
  it("retorna unmapped_user quando junction_user_id não mapeia ninguém", async () => {
    const { client, upserts } = mockSupabase({ patient: null });
    const result = await processJunctionEvent(
      envelope("daily.data.body.created", { calendar_date: "2026-04-26", weight: 80 }),
      client,
    );
    expect(result.status).toBe("skipped");
    expect(result.reason).toBe("unmapped_user");
    expect(upserts).toHaveLength(0);
  });

  it("retorna error quando o lookup do paciente falha", async () => {
    const { client } = mockSupabase({ patientLookupError: { message: "rls denied" } });
    const result = await processJunctionEvent(
      envelope("daily.data.body.created", { calendar_date: "2026-04-26", weight: 80 }),
      client,
    );
    expect(result.status).toBe("error");
    expect(result.error).toMatch(/patient_lookup_failed/);
  });
});

// ─── Body events ───────────────────────────────────────────────────────────

describe("processJunctionEvent — body", () => {
  let mock: ReturnType<typeof mockSupabase>;
  beforeEach(() => {
    mock = mockSupabase();
  });

  it("upserta weight_kg em daily_checkins", async () => {
    const result = await processJunctionEvent(
      envelope("daily.data.body.created", {
        calendar_date: "2026-04-26",
        weight: 80.567,
        source_provider: "apple_health_kit",
      }),
      mock.client,
    );
    expect(result.status).toBe("processed");
    expect(result.patient_id).toBe("pat-1");
    expect(mock.upserts).toHaveLength(1);
    expect(mock.upserts[0].row).toMatchObject({
      patient_id: "pat-1",
      date: "2026-04-26",
      source: "apple_health",
      data_origin: "apple_health",
      weight_kg: 80.57,
    });
    expect(mock.upserts[0].options).toEqual({ onConflict: "patient_id,date" });
  });

  it("aceita historical.data.body.created (backfill)", async () => {
    const result = await processJunctionEvent(
      envelope("historical.data.body.created", {
        calendar_date: "2026-03-15",
        weight: 79.2,
      }),
      mock.client,
    );
    expect(result.status).toBe("processed");
    expect(mock.upserts[0].row.date).toBe("2026-03-15");
  });

  it("skipped quando não há calendar_date", async () => {
    const result = await processJunctionEvent(
      envelope("daily.data.body.created", { weight: 80 }),
      mock.client,
    );
    expect(result.status).toBe("skipped");
    expect(result.reason).toBe("missing_calendar_date");
    expect(mock.upserts).toHaveLength(0);
  });

  it("skipped quando o evento não tem nenhuma métrica conhecida", async () => {
    const result = await processJunctionEvent(
      envelope("daily.data.body.created", {
        calendar_date: "2026-04-26",
        visceral_fat: 5,
      }),
      mock.client,
    );
    expect(result.status).toBe("skipped");
    expect(result.reason).toBe("no_metrics");
  });

  it("source = wearable quando provider é desconhecido", async () => {
    await processJunctionEvent(
      envelope("daily.data.body.created", {
        calendar_date: "2026-04-26",
        weight: 80,
        source_provider: "garmin",
      }),
      mock.client,
    );
    expect(mock.upserts[0].row.source).toBe("wearable");
    expect(mock.upserts[0].row.data_origin).toBe("garmin");
  });
});

// ─── Sleep events ──────────────────────────────────────────────────────────

describe("processJunctionEvent — sleep", () => {
  let mock: ReturnType<typeof mockSupabase>;
  beforeEach(() => {
    mock = mockSupabase();
  });

  it("usa total_sleep quando presente e atribui à data de wake", async () => {
    const result = await processJunctionEvent(
      envelope("daily.data.sleep.created", {
        bedtime_start: "2026-04-25T23:30:00-03:00",
        bedtime_end: "2026-04-26T07:30:00-03:00",
        total_sleep: 27000, // 7.5h
        duration: 28800,
      }),
      mock.client,
    );
    expect(result.status).toBe("processed");
    expect(mock.upserts[0].row).toMatchObject({
      date: "2026-04-26",
      sleep_hours: 7.5,
    });
  });

  it("cai pra duration quando total_sleep ausente", async () => {
    await processJunctionEvent(
      envelope("daily.data.sleep.created", {
        bedtime_start: "2026-04-25T23:30:00-03:00",
        bedtime_end: "2026-04-26T07:30:00-03:00",
        duration: 28800, // 8h
      }),
      mock.client,
    );
    expect(mock.upserts[0].row.sleep_hours).toBe(8);
  });

  it("persiste scores e HR de repouso quando presentes", async () => {
    await processJunctionEvent(
      envelope("daily.data.sleep.created", {
        bedtime_start: "2026-04-25T23:30:00-03:00",
        bedtime_end: "2026-04-26T07:30:00-03:00",
        total_sleep: 27000,
        sleep_score: 88,
        recovery_score: 71,
        resting_heart_rate: 54,
        source_provider: "oura",
      }),
      mock.client,
    );
    expect(mock.upserts[0].row).toMatchObject({
      source: "wearable",
      data_origin: "oura",
      sleep_score: 88,
      recovery_score: 71,
      hr_rest_bpm: 54,
    });
  });

  it("skipped quando bedtime_end ausente", async () => {
    const result = await processJunctionEvent(
      envelope("daily.data.sleep.created", { duration: 28800 }),
      mock.client,
    );
    expect(result.status).toBe("skipped");
    expect(result.reason).toBe("missing_bedtime_end");
  });

  it("skipped quando duração é zero ou ausente", async () => {
    const result = await processJunctionEvent(
      envelope("daily.data.sleep.created", {
        bedtime_end: "2026-04-26T07:30:00-03:00",
        total_sleep: 0,
      }),
      mock.client,
    );
    expect(result.status).toBe("skipped");
    expect(result.reason).toBe("no_sleep_duration");
  });
});

// ─── Workouts events ───────────────────────────────────────────────────────

describe("processJunctionEvent — workouts", () => {
  it("seta trained=true com data do start_time", async () => {
    const mock = mockSupabase();
    const result = await processJunctionEvent(
      envelope("daily.data.workouts.created", {
        start_time: "2026-04-26T06:00:00-03:00",
        end_time: "2026-04-26T07:00:00-03:00",
        type: "running",
        source_provider: "apple_health_kit",
      }),
      mock.client,
    );
    expect(result.status).toBe("processed");
    expect(mock.upserts[0].row).toMatchObject({
      patient_id: "pat-1",
      date: "2026-04-26",
      source: "apple_health",
      data_origin: "apple_health",
      trained: true,
    });
  });

  it("skipped quando start_time ausente", async () => {
    const mock = mockSupabase();
    const result = await processJunctionEvent(
      envelope("daily.data.workouts.created", { type: "yoga" }),
      mock.client,
    );
    expect(result.status).toBe("skipped");
    expect(result.reason).toBe("missing_start_time");
  });

  it("processa eventos workouts.updated", async () => {
    const mock = mockSupabase();
    const result = await processJunctionEvent(
      envelope("daily.data.workouts.updated", {
        start_time: "2026-04-26T18:00:00-03:00",
        end_time: "2026-04-26T19:00:00-03:00",
        type: "strength_training",
        source_provider: "garmin",
      }),
      mock.client,
    );
    expect(result.status).toBe("processed");
    expect(mock.upserts[0].row).toMatchObject({
      date: "2026-04-26",
      source: "wearable",
      data_origin: "garmin",
      trained: true,
    });
  });
});

// ─── Activity events ───────────────────────────────────────────────────────

describe("processJunctionEvent — activity", () => {
  it("é skipped no MVP (passos/calorias ainda não persistem)", async () => {
    const mock = mockSupabase();
    const result = await processJunctionEvent(
      envelope("daily.data.activity.created", {
        calendar_date: "2026-04-26",
        steps: 10500,
        source_provider: "health_connect",
      }),
      mock.client,
    );
    expect(result.status).toBe("processed");
    expect(mock.upserts[0].row).toMatchObject({
      patient_id: "pat-1",
      date: "2026-04-26",
      source: "google_fit",
      data_origin: "health_connect",
      steps: 10500,
    });
  });

  it("skipped quando activity nao tem metrica persistivel", async () => {
    const mock = mockSupabase();
    const result = await processJunctionEvent(
      envelope("daily.data.activity.created", {
        calendar_date: "2026-04-26",
        calories_total: 2400,
      }),
      mock.client,
    );
    expect(result.status).toBe("skipped");
    expect(result.reason).toBe("no_activity_metrics");
    expect(mock.upserts).toHaveLength(0);
  });

  it("processa eventos activity.updated", async () => {
    const mock = mockSupabase();
    const result = await processJunctionEvent(
      envelope("daily.data.activity.updated", {
        calendar_date: "2026-04-26",
        steps: 8123,
        resting_heart_rate: 58,
        source_provider: "oura",
      }),
      mock.client,
    );
    expect(result.status).toBe("processed");
    expect(mock.upserts[0].row).toMatchObject({
      date: "2026-04-26",
      source: "wearable",
      data_origin: "oura",
      steps: 8123,
      hr_rest_bpm: 58,
    });
  });
});

describe("processJunctionEvent - heartrate", () => {
  it("processa daily.data.heartrate.created como batimento de repouso", async () => {
    const mock = mockSupabase();
    const result = await processJunctionEvent(
      envelope("daily.data.heartrate.created", {
        calendar_date: "2026-04-26",
        resting_heart_rate: 52,
        source_provider: "whoop",
      }),
      mock.client,
    );
    expect(result.status).toBe("processed");
    expect(mock.upserts[0].row).toMatchObject({
      date: "2026-04-26",
      source: "wearable",
      data_origin: "whoop",
      hr_rest_bpm: 52,
    });
  });
});

// ─── Unknown event types ───────────────────────────────────────────────────

describe("processJunctionEvent — desconhecidos", () => {
  it("retorna skipped/unknown_event preservando o tipo", async () => {
    const mock = mockSupabase();
    const result = await processJunctionEvent(
      envelope("daily.data.oxygen.created", { spo2: 98 }),
      mock.client,
    );
    expect(result.status).toBe("skipped");
    expect(result.reason).toBe("unknown_event:daily.data.oxygen.created");
  });
});

// ─── Falhas no upsert ──────────────────────────────────────────────────────

describe("processJunctionEvent — erros de DB", () => {
  it("retorna status=error quando o upsert falha", async () => {
    const mock = mockSupabase({ upsertError: { message: "constraint violated" } });
    const result = await processJunctionEvent(
      envelope("daily.data.body.created", {
        calendar_date: "2026-04-26",
        weight: 80,
      }),
      mock.client,
    );
    expect(result.status).toBe("error");
    expect(result.error).toMatch(/daily_checkins_upsert_failed/);
    expect(result.error).toMatch(/constraint violated/);
  });
});
