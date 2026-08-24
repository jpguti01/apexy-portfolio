// src/lib/trust/types.ts

export type Tier = 'unranked' | 'bronze' | 'silver' | 'gold';

export type DoctorInputs = {
  // identidade
  has_validated_council: boolean;       // CRM/CRN/CREF validado
  has_cpf: boolean;
  // perfil
  has_published_profile: boolean;       // bio≥100, foto, especialidade, valor
  tutorial_completed_at: Date | null;
  essential_tutorials_watched: number;  // 0-3 (≥80% cada)
  // operação
  confirmed_appointments: number;
  reviews_count: number;
  reviews_avg: number;
  active_slots_count: number;
  has_payout_configured: boolean;
  avg_response_time_hours_30d: number | null;
  // excelência
  cancellation_rate_90d: number;        // 0-1
  has_published_portfolio: boolean;
};

export type TierChecks = Record<string, boolean>;

export type TierSnapshot = {
  bronze: { passed: boolean; checks: TierChecks };
  silver: { passed: boolean; checks: TierChecks };
  gold:   { passed: boolean; checks: TierChecks };
  metrics: DoctorInputs;
  evaluated_at: string;            // ISO
};

export type MissingCriterion = {
  key: string;
  label: string;
  cta?: { href: string; text: string };
};

export type EvaluatedTier = {
  tier: Tier;
  snapshot: TierSnapshot;
  missingForNext: MissingCriterion[];
};

export type TransitionResult = {
  newTier: Tier;
  changed: boolean;
  newFailStreak: number;
  reason: 'auto:upgrade' | 'auto:downgrade' | 'auto:stable' | 'auto:streak-incremented';
};
