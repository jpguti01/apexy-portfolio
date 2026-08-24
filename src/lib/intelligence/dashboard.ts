import type { SupabaseClient } from "@supabase/supabase-js";
import { untyped } from "@/lib/supabase/untyped";

export type IntelligenceDashboard = {
  kpis: {
    latestScores: number;
    avgLongevity: number;
    avgConsistency: number;
    avgRecovery: number;
    avgDataCompleteness: number;
    openSignals: number;
    highSignals: number;
    activePatientDays14d: number;
    connectedHealthRecords14d: number;
    marketplaceBookingRate30d: number;
    apexSuccessRate30d: number;
    cohortRows30d: number;
  };
  latestScores: ScoreRow[];
  openSignals: SafetySignalRow[];
  marketplace: MarketplaceDoctorRow[];
  apexUsage: ApexUsageRow[];
  cohorts: CohortRow[];
  people: {
    patientNames: Record<string, string>;
    doctorNames: Record<string, string>;
  };
  errors: string[];
};

export type ScoreRow = {
  patient_id: string;
  score_date: string;
  longevity_score: number;
  consistency_score: number;
  recovery_score: number;
  data_completeness_score: number;
  insight_level: string;
  recommendation_key: string;
  calculated_at: string;
};

export type SafetySignalRow = {
  id: string;
  patient_id: string | null;
  doctor_id: string | null;
  source_date: string;
  signal_key: string;
  severity: string;
  status: string;
  confidence: number | string;
  title: string;
  summary: string;
  recommended_action: string | null;
  created_at: string;
};

export type MarketplaceDoctorRow = {
  doctor_id: string;
  trust_tier: string | null;
  profile_views: number;
  post_views: number;
  appointments_started: number;
  appointments_confirmed: number;
  paid_amount: number | string | null;
  booking_rate_pct: number | string | null;
};

export type ApexUsageRow = {
  usage_date: string;
  scope: string;
  role: string;
  calls: number;
  successful_calls: number;
  failed_calls: number;
  success_rate_pct: number | string | null;
};

export type CohortRow = {
  fact_date: string;
  subscription_tier: string;
  nutrition_goal: string;
  activity_level: string;
  sample_size: number;
  avg_sleep_score: number | string | null;
  avg_recovery_score: number | string | null;
  checkin_rate_pct: number | string | null;
  adherence_rate_pct: number | string | null;
  training_rate_pct: number | string | null;
  connected_data_rate_pct: number | string | null;
};

export async function fetchIntelligenceDashboard(
  supabase: SupabaseClient,
): Promise<IntelligenceDashboard> {
  const db = untyped(supabase);
  const today = new Date().toISOString().slice(0, 10);
  const since14 = daysAgo(today, 13);
  const since30 = daysAgo(today, 29);
  const errors: string[] = [];

  const [scoresRes, signalsRes, patientFactsRes, connectRes, marketplaceRes, apexRes, cohortsRes] =
    await Promise.all([
      db
        .from("apex_patient_scores")
        .select(
          "patient_id, score_date, longevity_score, consistency_score, recovery_score, data_completeness_score, insight_level, recommendation_key, calculated_at",
        )
        .order("calculated_at", { ascending: false })
        .limit(5000),
      db
        .from("apex_safety_signals")
        .select(
          "id, patient_id, doctor_id, source_date, signal_key, severity, status, confidence, title, summary, recommended_action, created_at",
        )
        .in("status", ["open", "acknowledged"])
        .order("created_at", { ascending: false })
        .limit(50),
      db
        .from("analytics_daily_patient_facts")
        .select("patient_id, fact_date", { count: "exact", head: false })
        .gte("fact_date", since14)
        .limit(5000),
      db
        .from("analytics_connect_ingestion_daily")
        .select("health_records")
        .gte("fact_date", since14)
        .limit(5000),
      db
        .from("analytics_doctor_funnel_daily")
        .select(
          "doctor_id, trust_tier, profile_views, post_views, appointments_started, appointments_confirmed, paid_amount, booking_rate_pct",
        )
        .gte("fact_date", since30)
        .limit(5000),
      db
        .from("analytics_apex_usage_daily")
        .select("usage_date, scope, role, calls, successful_calls, failed_calls, success_rate_pct")
        .gte("usage_date", since30)
        .order("usage_date", { ascending: false })
        .limit(300),
      db
        .from("analytics_research_cohort_daily")
        .select(
          "fact_date, subscription_tier, nutrition_goal, activity_level, sample_size, avg_sleep_score, avg_recovery_score, checkin_rate_pct, adherence_rate_pct, training_rate_pct, connected_data_rate_pct",
        )
        .gte("fact_date", since30)
        .order("fact_date", { ascending: false })
        .limit(100),
    ]);

  const latestScores = uniqueLatestByPatient(readRows<ScoreRow>(scoresRes, "scores", errors));
  const openSignals = readRows<SafetySignalRow>(signalsRes, "safety signals", errors);
  const patientFacts = readRows<{ patient_id: string; fact_date: string }>(
    patientFactsRes,
    "patient facts",
    errors,
  );
  const connectRows = readRows<{ health_records: number }>(connectRes, "connect ingestion", errors);
  const marketplaceRows = rollupMarketplace(
    readRows<MarketplaceDoctorRow>(marketplaceRes, "marketplace funnel", errors),
  );
  const apexUsage = readRows<ApexUsageRow>(apexRes, "apex usage", errors);
  const cohorts = readRows<CohortRow>(cohortsRes, "research cohorts", errors);
  const people = await fetchPeopleNames(supabase, {
    patientIds: [
      ...latestScores.map((row) => row.patient_id),
      ...openSignals.map((row) => row.patient_id).filter((id): id is string => Boolean(id)),
    ],
    doctorIds: [
      ...openSignals.map((row) => row.doctor_id).filter((id): id is string => Boolean(id)),
      ...marketplaceRows.map((row) => row.doctor_id),
    ],
  });

  const totalApexCalls = sum(apexUsage, (r) => r.calls);
  const successfulApexCalls = sum(apexUsage, (r) => r.successful_calls);
  const marketplaceViews = sum(marketplaceRows, (r) => r.profile_views + r.post_views);
  const marketplaceAppointments = sum(marketplaceRows, (r) => r.appointments_started);

  return {
    kpis: {
      latestScores: latestScores.length,
      avgLongevity: avgScore(latestScores, (r) => r.longevity_score),
      avgConsistency: avgScore(latestScores, (r) => r.consistency_score),
      avgRecovery: avgScore(latestScores, (r) => r.recovery_score),
      avgDataCompleteness: avgScore(latestScores, (r) => r.data_completeness_score),
      openSignals: openSignals.length,
      highSignals: openSignals.filter((s) => s.severity === "high" || s.severity === "critical")
        .length,
      activePatientDays14d: patientFacts.length,
      connectedHealthRecords14d: sum(connectRows, (r) => r.health_records),
      marketplaceBookingRate30d:
        marketplaceViews > 0 ? round1((marketplaceAppointments / marketplaceViews) * 100) : 0,
      apexSuccessRate30d:
        totalApexCalls > 0 ? round1((successfulApexCalls / totalApexCalls) * 100) : 0,
      cohortRows30d: cohorts.length,
    },
    latestScores,
    openSignals,
    marketplace: marketplaceRows.slice(0, 12),
    apexUsage: apexUsage.slice(0, 30),
    cohorts: cohorts.slice(0, 12),
    people,
    errors,
  };
}

async function fetchPeopleNames(
  supabase: SupabaseClient,
  ids: { patientIds: string[]; doctorIds: string[] },
): Promise<IntelligenceDashboard["people"]> {
  const db = untyped(supabase);
  const patientIds = [...new Set(ids.patientIds)].slice(0, 200);
  const doctorIds = [...new Set(ids.doctorIds)].slice(0, 200);

  const [patientsRes, doctorsRes] = await Promise.all([
    patientIds.length > 0
      ? db.from("patients").select("id, profile_id").in("id", patientIds)
      : Promise.resolve({ data: [], error: null }),
    doctorIds.length > 0
      ? db.from("doctors").select("id, profile_id").in("id", doctorIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  type EntityProfile = { id: string; profile_id: string | null };
  const patientRows = ((patientsRes.data as EntityProfile[] | null) ?? []).filter(
    (row) => row.profile_id,
  );
  const doctorRows = ((doctorsRes.data as EntityProfile[] | null) ?? []).filter(
    (row) => row.profile_id,
  );
  const profileIds = [
    ...new Set([...patientRows.map((row) => row.profile_id), ...doctorRows.map((row) => row.profile_id)]),
  ].filter((id): id is string => Boolean(id));

  const profilesRes =
    profileIds.length > 0
      ? await db.from("profiles").select("id, name").in("id", profileIds)
      : { data: [], error: null };

  const profileNames = new Map(
    (((profilesRes.data as Array<{ id: string; name: string | null }> | null) ?? [])).map((row) => [
      row.id,
      row.name ?? "Sem nome",
    ]),
  );

  const patientNames: Record<string, string> = {};
  for (const row of patientRows) {
    if (row.profile_id) patientNames[row.id] = profileNames.get(row.profile_id) ?? shortId(row.id);
  }

  const doctorNames: Record<string, string> = {};
  for (const row of doctorRows) {
    if (row.profile_id) doctorNames[row.id] = profileNames.get(row.profile_id) ?? shortId(row.id);
  }

  return { patientNames, doctorNames };
}

function readRows<T>(
  response: { data?: unknown; error?: { message?: string } | null },
  label: string,
  errors: string[],
): T[] {
  if (response.error) {
    errors.push(`${label}: ${response.error.message ?? "query failed"}`);
    return [];
  }
  return (response.data as T[] | null) ?? [];
}

function uniqueLatestByPatient(rows: ScoreRow[]): ScoreRow[] {
  const seen = new Set<string>();
  const latest: ScoreRow[] = [];
  for (const row of rows) {
    if (seen.has(row.patient_id)) continue;
    seen.add(row.patient_id);
    latest.push(row);
  }
  return latest;
}

function rollupMarketplace(rows: MarketplaceDoctorRow[]): MarketplaceDoctorRow[] {
  const byDoctor = new Map<string, MarketplaceDoctorRow>();
  for (const row of rows) {
    const existing = byDoctor.get(row.doctor_id);
    if (!existing) {
      byDoctor.set(row.doctor_id, { ...row, paid_amount: Number(row.paid_amount ?? 0) });
      continue;
    }
    existing.profile_views += row.profile_views;
    existing.post_views += row.post_views;
    existing.appointments_started += row.appointments_started;
    existing.appointments_confirmed += row.appointments_confirmed;
    existing.paid_amount = Number(existing.paid_amount ?? 0) + Number(row.paid_amount ?? 0);
    const views = existing.profile_views + existing.post_views;
    existing.booking_rate_pct =
      views > 0 ? round1((existing.appointments_started / views) * 100) : 0;
  }

  return Array.from(byDoctor.values()).sort(
    (a, b) => b.appointments_started - a.appointments_started,
  );
}

function avgScore<T>(rows: T[], pick: (row: T) => number): number {
  if (rows.length === 0) return 0;
  return Math.round(rows.reduce((total, row) => total + pick(row), 0) / rows.length);
}

function sum<T>(rows: T[], pick: (row: T) => number): number {
  return rows.reduce((total, row) => total + pick(row), 0);
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function shortId(id: string): string {
  return id.length > 8 ? `${id.slice(0, 8)}...` : id;
}

function daysAgo(today: string, days: number): string {
  const date = new Date(`${today}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}
