/**
 * Revenue split fallback by source_type.
 *
 * Current subscription flows should pass explicit specialist/apex cents from
 * the assignment snapshot via recordEarning. These percentages remain as a
 * safe legacy/default fallback when an older flow does not have persisted
 * split values.
 *
 * Fallback model:
 * - Pro subscription: mirrors the current R$149 snapshot (R$110 specialist / R$39 Apex)
 * - Master subscription: mirrors one Master Duo seat (R$110 specialist / R$39.50 Apex)
 * - Consultation: 85% specialist / 15% Apex commission
 *
 * Apex keeps the rounding remainder.
 */

export type EarningSourceType = "subscription_pro" | "subscription_master" | "consultation";

export const SPLIT_PERCENTAGES: Record<EarningSourceType, { specialist: number; apex: number }> = {
  subscription_pro: { specialist: 110 / 149, apex: 39 / 149 },
  subscription_master: { specialist: 110 / 149.5, apex: 39.5 / 149.5 },
  consultation: { specialist: 0.85, apex: 0.15 },
};

export interface SplitAmounts {
  specialistCents: number;
  apexCents: number;
}

export function calculateSplit(
  sourceType: EarningSourceType,
  grossCents: number,
): SplitAmounts {
  if (grossCents <= 0) return { specialistCents: 0, apexCents: 0 };

  const pcts = SPLIT_PERCENTAGES[sourceType];
  const specialistCents = Math.round(grossCents * pcts.specialist);
  const apexCents = grossCents - specialistCents;

  return { specialistCents, apexCents };
}
