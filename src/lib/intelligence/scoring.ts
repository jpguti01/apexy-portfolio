import type {
  DailyPatientFact,
  IntelligenceRecommendation,
  PatientIntelligenceSnapshot,
  SafetySignalDraft,
  ScoreDriver,
} from "./types";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function buildPatientIntelligenceSnapshot(
  facts: DailyPatientFact[],
  opts: { today?: string } = {},
): PatientIntelligenceSnapshot | null {
  if (facts.length === 0) return null;

  const ordered = [...facts].sort((a, b) => a.factDate.localeCompare(b.factDate));
  const patientId = ordered[0].patientId;
  const assignedDoctorId = latestKnownDoctorId(ordered);
  const today = opts.today ?? new Date().toISOString().slice(0, 10);
  const recent7 = takeRecentDays(ordered, today, 7);
  const recent14 = takeRecentDays(ordered, today, 14);
  const recent30 = takeRecentDays(ordered, today, 30);

  const dataCompletenessScore = computeDataCompletenessScore(recent7);
  const consistencyScore = computeConsistencyScore(recent7);
  const recoveryScore = computeRecoveryScore(recent14);
  const activityScore = computeActivityScore(recent14);
  const longevityScore = clampScore(
    Math.round(
      consistencyScore * 0.35 +
        recoveryScore * 0.3 +
        dataCompletenessScore * 0.2 +
        activityScore * 0.15,
    ),
  );

  const safetySignals = buildSafetySignals({ facts: ordered, recent7, recent14, today });
  const insightLevel = getInsightLevel({
    dataCompletenessScore,
    recoveryScore,
    consistencyScore,
    longevityScore,
    safetySignals,
  });
  const recommendationKey = getRecommendationKey({
    dataCompletenessScore,
    recoveryScore,
    consistencyScore,
    longevityScore,
    safetySignals,
  });

  return {
    patientId,
    assignedDoctorId,
    scoreDate: today,
    longevityScore,
    consistencyScore,
    recoveryScore,
    dataCompletenessScore,
    insightLevel,
    recommendationKey,
    drivers: buildDrivers({
      dataCompletenessScore,
      consistencyScore,
      recoveryScore,
      activityScore,
      recent7,
    }),
    evidence: {
      window_days: recent30.length,
      recent_days: recent7.length,
      activity_score: activityScore,
      latest_fact_date: ordered.at(-1)?.factDate ?? null,
      signal_count: safetySignals.length,
    },
    safetySignals,
  };
}

export function computeDataCompletenessScore(facts: DailyPatientFact[]): number {
  if (facts.length === 0) return 0;

  const dayScores = facts.map((fact) => {
    const slots = [
      fact.checkinDone,
      fact.weightKg !== null,
      fact.sleepScore !== null || fact.recoveryScore !== null || fact.connectedSleepCount > 0,
      fact.steps !== null || fact.connectedBiometricsCount > 0,
      fact.foodLogs > 0 || fact.mealsCompleted > 0 || fact.workoutsCompleted > 0 || fact.trained,
    ];
    return slots.filter(Boolean).length / slots.length;
  });

  return clampScore(Math.round(avg(dayScores) * 100));
}

export function computeConsistencyScore(facts: DailyPatientFact[]): number {
  if (facts.length === 0) return 0;

  const checkinRate = rate(facts, (f) => f.checkinDone);
  const planRate = rate(facts, (f) => f.followedPlan);
  const trainingRate = rate(facts, (f) => f.trained || f.workoutsCompleted > 0);
  const nutritionRate = rate(facts, (f) => f.mealsCompleted > 0 || f.foodLogs > 0);

  return clampScore(
    Math.round(checkinRate * 35 + planRate * 25 + trainingRate * 20 + nutritionRate * 20),
  );
}

export function computeRecoveryScore(facts: DailyPatientFact[]): number {
  if (facts.length === 0) return 50;

  const recoverySignals = facts
    .map((f) => f.recoveryScore ?? f.sleepScore)
    .filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  const sleepHours = facts
    .map((f) => f.sleepHours)
    .filter((v): v is number => typeof v === "number" && Number.isFinite(v));

  let score = recoverySignals.length > 0 ? avg(recoverySignals) : 55;

  const avgSleepHours = sleepHours.length > 0 ? avg(sleepHours) : null;
  if (avgSleepHours !== null && avgSleepHours < 6) score -= 10;
  if (avgSleepHours !== null && avgSleepHours >= 7.5) score += 5;

  const hrPenalty = restingHeartRatePenalty(facts);
  score -= hrPenalty;

  return clampScore(Math.round(score));
}

export function computeActivityScore(facts: DailyPatientFact[]): number {
  if (facts.length === 0) return 0;

  const stepsValues = facts
    .map((f) => f.steps)
    .filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  const avgSteps = stepsValues.length > 0 ? avg(stepsValues) : 0;
  const stepsScore = Math.min(100, (avgSteps / 8000) * 100);
  const workoutRate = rate(facts, (f) => f.trained || f.workoutsCompleted > 0) * 100;

  return clampScore(Math.round(stepsScore * 0.55 + workoutRate * 0.45));
}

function buildSafetySignals(args: {
  facts: DailyPatientFact[];
  recent7: DailyPatientFact[];
  recent14: DailyPatientFact[];
  today: string;
}): SafetySignalDraft[] {
  const { facts, recent7, recent14, today } = args;
  const signals: SafetySignalDraft[] = [];

  const recentRecovery = recent7
    .map((f) => f.recoveryScore ?? f.sleepScore)
    .filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  if (recentRecovery.length >= 2 && avg(recentRecovery.slice(-3)) < 45) {
    signals.push({
      signalKey: "low_recovery_3d",
      severity: "high",
      confidence: 0.82,
      title: "Recuperacao baixa",
      summary: "Os ultimos sinais de sono/recuperacao estao abaixo do ideal.",
      recommendedAction: "Sugerir Recovery Day e evitar progressao de carga ate o paciente melhorar.",
      evidence: {
        avg_recent_recovery: round1(avg(recentRecovery.slice(-3))),
        samples: recentRecovery.length,
        source_date: today,
      },
    });
  }

  const lastFive = recent7.slice(-5);
  const activeDays = lastFive.filter((f) => f.trained || f.workoutsCompleted > 0).length;
  const checkinDays = lastFive.filter((f) => f.checkinDone).length;
  if (lastFive.length >= 5 && activeDays === 0 && checkinDays <= 2) {
    signals.push({
      signalKey: "persistent_inactivity_5d",
      severity: "medium",
      confidence: 0.76,
      title: "Inatividade persistente",
      summary: "Nao ha treino registrado nos ultimos 5 dias e os check-ins cairam.",
      recommendedAction: "Acionar reengajamento curto e revisar friccao do plano.",
      evidence: { active_days_5d: activeDays, checkin_days_5d: checkinDays },
    });
  }

  const weightShift = computeWeightShiftPct(recent14);
  if (weightShift !== null && Math.abs(weightShift) >= 3) {
    signals.push({
      signalKey: "rapid_weight_shift_14d",
      severity: Math.abs(weightShift) >= 5 ? "high" : "medium",
      confidence: 0.74,
      title: "Mudanca rapida de peso",
      summary: "A variacao recente de peso passou do limite esperado para acompanhamento comum.",
      recommendedAction: "Confirmar contexto com o paciente antes de ajustar dieta ou treino.",
      evidence: { shift_pct: round1(weightShift), window_days: 14 },
    });
  }

  const hrPenalty = restingHeartRatePenalty(facts);
  if (hrPenalty >= 8) {
    signals.push({
      signalKey: "resting_hr_elevated",
      severity: "medium",
      confidence: 0.7,
      title: "FC de repouso elevada",
      summary: "A frequencia cardiaca de repouso recente subiu contra a linha de base.",
      recommendedAction: "Investigar sono, estresse, doenca recente e carga de treino.",
      evidence: { penalty: hrPenalty },
    });
  }

  if (computeDataCompletenessScore(recent7) < 25) {
    signals.push({
      signalKey: "low_data_completeness",
      severity: "low",
      confidence: 0.9,
      title: "Poucos dados recentes",
      summary: "Ainda faltam sinais suficientes para personalizacao forte.",
      recommendedAction: "Pedir check-in simples ou conectar Apple Health/Health Connect.",
      evidence: { completeness_score: computeDataCompletenessScore(recent7) },
    });
  }

  return signals;
}

function buildDrivers(args: {
  dataCompletenessScore: number;
  consistencyScore: number;
  recoveryScore: number;
  activityScore: number;
  recent7: DailyPatientFact[];
}): ScoreDriver[] {
  const { dataCompletenessScore, consistencyScore, recoveryScore, activityScore, recent7 } = args;
  const trainingDays = recent7.filter((f) => f.trained || f.workoutsCompleted > 0).length;

  return [
    {
      key: "consistency",
      label: "Consistencia 7d",
      impact: consistencyScore >= 70 ? "positive" : consistencyScore < 40 ? "negative" : "neutral",
      value: consistencyScore,
    },
    {
      key: "recovery",
      label: "Recuperacao",
      impact: recoveryScore >= 70 ? "positive" : recoveryScore < 45 ? "negative" : "neutral",
      value: recoveryScore,
    },
    {
      key: "data_completeness",
      label: "Qualidade de dados",
      impact: dataCompletenessScore >= 70 ? "positive" : dataCompletenessScore < 35 ? "negative" : "neutral",
      value: dataCompletenessScore,
    },
    {
      key: "activity",
      label: "Atividade",
      impact: activityScore >= 70 ? "positive" : activityScore < 35 ? "negative" : "neutral",
      value: `${trainingDays}/7 treinos`,
    },
  ];
}

function getInsightLevel(args: {
  dataCompletenessScore: number;
  recoveryScore: number;
  consistencyScore: number;
  longevityScore: number;
  safetySignals: SafetySignalDraft[];
}) {
  const hasHighSignal = args.safetySignals.some(
    (s) => s.severity === "high" || s.severity === "critical",
  );
  if (args.dataCompletenessScore < 25) return "insufficient";
  if (hasHighSignal || args.recoveryScore < 45) return "watch";
  if (args.longevityScore >= 75 && args.consistencyScore >= 70) return "strong";
  return "baseline";
}

function getRecommendationKey(args: {
  dataCompletenessScore: number;
  recoveryScore: number;
  consistencyScore: number;
  longevityScore: number;
  safetySignals: SafetySignalDraft[];
}): IntelligenceRecommendation {
  if (args.dataCompletenessScore < 25) return "capture_data";
  if (args.recoveryScore < 45 || args.safetySignals.some((s) => s.signalKey === "low_recovery_3d")) {
    return "recovery_day";
  }
  if (args.consistencyScore < 40) return "consistency_reset";
  if (args.longevityScore >= 75) return "progression_ok";
  return "baseline";
}

function takeRecentDays(facts: DailyPatientFact[], today: string, days: number) {
  const end = parseDate(today).getTime();
  const start = end - (days - 1) * MS_PER_DAY;
  return facts.filter((fact) => {
    const time = parseDate(fact.factDate).getTime();
    return time >= start && time <= end;
  });
}

function restingHeartRatePenalty(facts: DailyPatientFact[]): number {
  const rows = facts
    .filter((f) => typeof f.restingHrBpm === "number")
    .sort((a, b) => a.factDate.localeCompare(b.factDate));
  if (rows.length < 6) return 0;

  const recent = rows.slice(-3).map((f) => f.restingHrBpm as number);
  const baseline = rows.slice(0, -3).slice(-14).map((f) => f.restingHrBpm as number);
  if (baseline.length < 3) return 0;

  const delta = avg(recent) - avg(baseline);
  if (delta >= 12) return 12;
  if (delta >= 8) return 8;
  return 0;
}

function computeWeightShiftPct(facts: DailyPatientFact[]): number | null {
  const weights = facts
    .filter((f) => typeof f.weightKg === "number" && f.weightKg > 0)
    .sort((a, b) => a.factDate.localeCompare(b.factDate));
  if (weights.length < 2) return null;

  const first = weights[0].weightKg as number;
  const last = weights.at(-1)?.weightKg;
  if (!last || first <= 0) return null;

  return ((last - first) / first) * 100;
}

function latestKnownDoctorId(facts: DailyPatientFact[]): string | null {
  for (const fact of [...facts].reverse()) {
    if (fact.assignedDoctorId) return fact.assignedDoctorId;
  }
  return null;
}

function rate(facts: DailyPatientFact[], pred: (fact: DailyPatientFact) => boolean): number {
  if (facts.length === 0) return 0;
  return facts.filter(pred).length / facts.length;
}

function avg(nums: number[]): number {
  if (nums.length === 0) return 0;
  return nums.reduce((sum, n) => sum + n, 0) / nums.length;
}

function clampScore(n: number): number {
  return Math.max(0, Math.min(100, n));
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function parseDate(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00.000Z`);
}
