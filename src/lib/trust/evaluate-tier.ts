// src/lib/trust/evaluate-tier.ts
import type { DoctorInputs, EvaluatedTier, Tier, TierChecks, TierSnapshot } from './types';
import { buildMissingCriterion } from './criteria';

type Flags = { tutorialsRequiredForBronze: boolean };

export function evaluateTier(inputs: DoctorInputs, flags: Flags): EvaluatedTier {
  const bronzeChecks: TierChecks = {
    has_validated_council: inputs.has_validated_council,
    has_cpf: inputs.has_cpf,
    has_published_profile: inputs.has_published_profile,
    tutorial_completed_at: inputs.tutorial_completed_at !== null,
    essential_tutorials_watched: flags.tutorialsRequiredForBronze
      ? inputs.essential_tutorials_watched >= 3
      : true,
  };
  const bronzePassed = Object.values(bronzeChecks).every(Boolean);

  const silverChecks: TierChecks = {
    confirmed_appointments_5: inputs.confirmed_appointments >= 5,
    reviews_avg_4_with_3: inputs.reviews_count >= 3 && inputs.reviews_avg >= 4.0,
    active_slots_10: inputs.active_slots_count >= 10,
    has_payout_configured: inputs.has_payout_configured,
    response_time_48h:
      inputs.avg_response_time_hours_30d === null ||  // sinal ainda não tracked (M9.1) → pass
      inputs.avg_response_time_hours_30d <= 48,
  };
  const silverPassed = bronzePassed && Object.values(silverChecks).every(Boolean);

  const goldChecks: TierChecks = {
    confirmed_appointments_30: inputs.confirmed_appointments >= 30,
    reviews_avg_4_7_with_10: inputs.reviews_count >= 10 && inputs.reviews_avg >= 4.7,
    cancellation_5pct_90d: inputs.cancellation_rate_90d <= 0.05,
    response_time_24h:
      inputs.avg_response_time_hours_30d === null ||  // sinal ainda não tracked (M9.1) → pass
      inputs.avg_response_time_hours_30d <= 24,
    has_published_portfolio: inputs.has_published_portfolio,
  };
  const goldPassed = silverPassed && Object.values(goldChecks).every(Boolean);

  const tier: Tier = goldPassed ? 'gold' : silverPassed ? 'silver' : bronzePassed ? 'bronze' : 'unranked';

  const snapshot: TierSnapshot = {
    bronze: { passed: bronzePassed, checks: bronzeChecks },
    silver: { passed: silverPassed, checks: silverChecks },
    gold: { passed: goldPassed, checks: goldChecks },
    metrics: inputs,
    evaluated_at: new Date().toISOString(),
  };

  const missingForNext = buildMissingForNext(tier, snapshot);

  return { tier, snapshot, missingForNext };
}

function buildMissingForNext(
  current: Tier,
  snapshot: TierSnapshot
): EvaluatedTier['missingForNext'] {
  if (current === 'gold') return [];
  const targetChecks =
    current === 'unranked' ? snapshot.bronze.checks
    : current === 'bronze' ? snapshot.silver.checks
    : snapshot.gold.checks;
  return Object.entries(targetChecks)
    .filter(([, passed]) => !passed)
    .map(([key]) => buildMissingCriterion(key));
}
