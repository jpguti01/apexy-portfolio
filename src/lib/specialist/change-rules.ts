/**
 * Regras de troca de especialista (Master).
 *
 * Modelo:
 * - >= 7 dias pra renovacao: troca livre, marca pending, cron aplica na renovacao
 * - < 7 dias: requer taxa antecipada (CHANGE_FEE_CENTS = R$ 99,50 = 50% do plano)
 *
 * Pure functions — sem fetch DB, sem side effects.
 */

export const CHANGE_FEE_CENTS = 99_50; // R$ 99,50 = 50% do plano Master
export const GRACE_DAYS = 7;
export const MS_PER_DAY = 24 * 60 * 60 * 1000;

export type ChangeDecision =
  | { kind: 'free'; daysUntilRenewal: number }
  | { kind: 'fee'; daysUntilRenewal: number; feeCents: number }
  | { kind: 'blocked'; reason: 'no_active_subscription' };

export function decideChange(input: {
  subscriptionExpiresAt: string | null;
  now?: Date;
}): ChangeDecision {
  const { subscriptionExpiresAt, now = new Date() } = input;

  if (!subscriptionExpiresAt) {
    return { kind: 'blocked', reason: 'no_active_subscription' };
  }

  const expiresMs = new Date(subscriptionExpiresAt).getTime();
  if (Number.isNaN(expiresMs)) {
    return { kind: 'blocked', reason: 'no_active_subscription' };
  }

  const daysUntilRenewal = Math.ceil((expiresMs - now.getTime()) / MS_PER_DAY);

  if (daysUntilRenewal <= GRACE_DAYS) {
    return { kind: 'free', daysUntilRenewal: Math.max(0, daysUntilRenewal) };
  }

  return {
    kind: 'fee',
    daysUntilRenewal,
    feeCents: CHANGE_FEE_CENTS,
  };
}
