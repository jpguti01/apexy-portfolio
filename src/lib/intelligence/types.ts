export type InsightLevel = "insufficient" | "baseline" | "watch" | "strong";

export type SafetySeverity = "info" | "low" | "medium" | "high" | "critical";

export type IntelligenceRecommendation =
  | "baseline"
  | "capture_data"
  | "recovery_day"
  | "consistency_reset"
  | "progression_ok";

export type DailyPatientFact = {
  patientId: string;
  assignedDoctorId: string | null;
  factDate: string;
  checkinDone: boolean;
  trained: boolean;
  followedPlan: boolean;
  weightKg: number | null;
  sleepHours: number | null;
  sleepScore: number | null;
  recoveryScore: number | null;
  restingHrBpm: number | null;
  steps: number | null;
  mealsCompleted: number;
  workoutsCompleted: number;
  workoutMinutes: number;
  foodLogs: number;
  connectedBiometricsCount: number;
  connectedSleepCount: number;
};

export type ScoreDriver = {
  key: string;
  label: string;
  impact: "positive" | "negative" | "neutral";
  value: number | string;
};

export type SafetySignalDraft = {
  signalKey: string;
  severity: SafetySeverity;
  confidence: number;
  title: string;
  summary: string;
  recommendedAction: string;
  evidence: Record<string, unknown>;
};

export type PatientIntelligenceSnapshot = {
  patientId: string;
  assignedDoctorId: string | null;
  scoreDate: string;
  longevityScore: number;
  consistencyScore: number;
  recoveryScore: number;
  dataCompletenessScore: number;
  insightLevel: InsightLevel;
  recommendationKey: IntelligenceRecommendation;
  drivers: ScoreDriver[];
  evidence: Record<string, unknown>;
  safetySignals: SafetySignalDraft[];
};

export type AnalyticsEventIngestInput = {
  name: string;
  props?: Record<string, unknown>;
  context?: Record<string, unknown>;
  source?: "server" | "client" | "cron" | "api" | "webhook" | "mobile" | "connect";
  sessionId?: string | null;
  eventVersion?: number;
};
