/**
 * Validação + cálculo de desconto de cupons.
 * Pure functions — sem fetch DB.
 */

export type DiscountType = "percentage" | "fixed_amount";
export type Tier = "pro" | "master";
export type BillingPeriod = "monthly" | "yearly";
export type Audience = "patient" | "doctor";

export interface CouponRow {
  id: string;
  code: string;
  discount_type: DiscountType;
  /** percentage: 0-100. fixed_amount: cents. */
  discount_value: number;
  applies_to_tiers: string[];
  applies_to_audience: string[];
  applies_to_billing_period: string | null;
  max_uses: number | null;
  used_count: number;
  per_user_limit: number;
  starts_at: string;
  expires_at: string | null;
  active: boolean;
}

export interface CouponContext {
  tier: Tier;
  billingPeriod: BillingPeriod;
  audience: Audience;
  grossCents: number;
  /** Quantas vezes o usuário já usou esse cupom */
  userRedemptionCount: number;
  now?: Date;
}

export type EligibilityResult =
  | { ok: true }
  | {
      ok: false;
      reason:
        | "inactive"
        | "not_yet_active"
        | "expired"
        | "exhausted"
        | "already_used"
        | "tier_not_eligible"
        | "audience_not_eligible"
        | "billing_period_not_eligible";
    };

export function validateCouponEligibility(
  coupon: CouponRow,
  ctx: CouponContext,
): EligibilityResult {
  if (!coupon.active) return { ok: false, reason: "inactive" };

  const now = ctx.now ?? new Date();

  if (new Date(coupon.starts_at) > now) {
    return { ok: false, reason: "not_yet_active" };
  }

  if (coupon.expires_at && new Date(coupon.expires_at) <= now) {
    return { ok: false, reason: "expired" };
  }

  if (coupon.max_uses !== null && coupon.used_count >= coupon.max_uses) {
    return { ok: false, reason: "exhausted" };
  }

  if (ctx.userRedemptionCount >= coupon.per_user_limit) {
    return { ok: false, reason: "already_used" };
  }

  if (!coupon.applies_to_tiers.includes(ctx.tier)) {
    return { ok: false, reason: "tier_not_eligible" };
  }

  if (!coupon.applies_to_audience.includes(ctx.audience)) {
    return { ok: false, reason: "audience_not_eligible" };
  }

  if (
    coupon.applies_to_billing_period &&
    coupon.applies_to_billing_period !== ctx.billingPeriod
  ) {
    return { ok: false, reason: "billing_period_not_eligible" };
  }

  return { ok: true };
}

export interface DiscountResult {
  discountCents: number;
  finalCents: number;
}

export function calculateDiscount(coupon: CouponRow, grossCents: number): DiscountResult {
  if (grossCents <= 0) return { discountCents: 0, finalCents: 0 };

  let discountCents: number;
  if (coupon.discount_type === "percentage") {
    // Percentage clamp 0-100
    const pct = Math.min(100, Math.max(0, coupon.discount_value)) / 100;
    discountCents = Math.round(grossCents * pct);
  } else {
    // Fixed amount em cents
    discountCents = Math.round(coupon.discount_value);
  }

  // Cap no gross (nunca preço negativo)
  if (discountCents > grossCents) discountCents = grossCents;

  return {
    discountCents,
    finalCents: grossCents - discountCents,
  };
}

export function translateRejectReason(reason: string): string {
  const map: Record<string, string> = {
    inactive: "Cupom desativado.",
    not_yet_active: "Cupom ainda não está válido.",
    expired: "Cupom expirado.",
    exhausted: "Cupom esgotado.",
    already_used: "Você já usou esse cupom.",
    tier_not_eligible: "Cupom não vale para esse plano.",
    audience_not_eligible: "Cupom não vale para você.",
    billing_period_not_eligible: "Cupom só vale para o outro período (mensal/anual).",
    not_found: "Cupom não encontrado.",
  };
  return map[reason] ?? "Cupom inválido.";
}
