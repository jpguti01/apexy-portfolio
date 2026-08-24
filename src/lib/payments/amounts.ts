type LegacyPaymentAmount = {
  amount: number | string;
  checkoutAmountCents: number | null;
  subscriptionId: string | null;
};

export function resolveOriginalChargeCents(payment: LegacyPaymentAmount): number {
  if (
    typeof payment.checkoutAmountCents === "number" &&
    Number.isFinite(payment.checkoutAmountCents) &&
    payment.checkoutAmountCents >= 0
  ) {
    return Math.round(payment.checkoutAmountCents);
  }

  const legacyAmount = Number(payment.amount);
  if (!Number.isFinite(legacyAmount) || legacyAmount < 0) return 0;

  // Legacy marketplace bundles used cents; the other old flows used BRL units.
  return payment.subscriptionId ? Math.round(legacyAmount) : Math.round(legacyAmount * 100);
}

export function calculateLateFeesBrl(
  settledCents: number,
  payment: LegacyPaymentAmount,
): number {
  if (!Number.isFinite(settledCents)) return 0;
  const deltaCents = Math.round(settledCents) - resolveOriginalChargeCents(payment);
  return deltaCents > 0 ? deltaCents / 100 : 0;
}
