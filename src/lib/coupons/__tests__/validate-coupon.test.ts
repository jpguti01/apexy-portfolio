import { describe, it, expect } from "vitest";
import { calculateDiscount, validateCouponEligibility, type CouponRow, type CouponContext } from "../validate-coupon";

const baseCoupon: CouponRow = {
  id: "c1",
  code: "WELCOME10",
  discount_type: "percentage",
  discount_value: 10,
  applies_to_tiers: ["pro", "master"],
  applies_to_audience: ["patient", "doctor"],
  applies_to_billing_period: null,
  max_uses: null,
  used_count: 0,
  per_user_limit: 1,
  starts_at: "2026-01-01T00:00:00Z",
  expires_at: null,
  active: true,
};

const baseContext: CouponContext = {
  tier: "pro",
  billingPeriod: "monthly",
  audience: "patient",
  grossCents: 79_00,
  userRedemptionCount: 0,
  now: new Date("2026-05-01T12:00:00Z"),
};

describe("calculateDiscount", () => {
  it("percentage 10% sobre R$79 = R$7.90", () => {
    const result = calculateDiscount({ ...baseCoupon, discount_type: "percentage", discount_value: 10 }, 79_00);
    expect(result.discountCents).toBe(7_90);
    expect(result.finalCents).toBe(71_10);
  });

  it("percentage 50% sobre R$199 = R$99.50", () => {
    const result = calculateDiscount({ ...baseCoupon, discount_type: "percentage", discount_value: 50 }, 199_00);
    expect(result.discountCents).toBe(99_50);
    expect(result.finalCents).toBe(99_50);
  });

  it("fixed_amount R$20 off sobre R$79 = R$59", () => {
    const result = calculateDiscount({ ...baseCoupon, discount_type: "fixed_amount", discount_value: 20_00 }, 79_00);
    expect(result.discountCents).toBe(20_00);
    expect(result.finalCents).toBe(59_00);
  });

  it("fixed_amount maior que gross é capped em gross (não negativo)", () => {
    const result = calculateDiscount({ ...baseCoupon, discount_type: "fixed_amount", discount_value: 200_00 }, 79_00);
    expect(result.discountCents).toBe(79_00);
    expect(result.finalCents).toBe(0);
  });

  it("percentage 100% = preço zerado mas não negativo", () => {
    const result = calculateDiscount({ ...baseCoupon, discount_type: "percentage", discount_value: 100 }, 79_00);
    expect(result.discountCents).toBe(79_00);
    expect(result.finalCents).toBe(0);
  });
});

describe("validateCouponEligibility", () => {
  it("válido com cenário base", () => {
    const result = validateCouponEligibility(baseCoupon, baseContext);
    expect(result.ok).toBe(true);
  });

  it("rejeita inativo", () => {
    const result = validateCouponEligibility({ ...baseCoupon, active: false }, baseContext);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("inactive");
  });

  it("rejeita antes de starts_at", () => {
    const result = validateCouponEligibility(
      { ...baseCoupon, starts_at: "2027-01-01T00:00:00Z" },
      baseContext,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("not_yet_active");
  });

  it("rejeita após expires_at", () => {
    const result = validateCouponEligibility(
      { ...baseCoupon, expires_at: "2026-01-01T00:00:00Z" },
      baseContext,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("expired");
  });

  it("rejeita quando max_uses esgotado", () => {
    const result = validateCouponEligibility(
      { ...baseCoupon, max_uses: 100, used_count: 100 },
      baseContext,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("exhausted");
  });

  it("rejeita quando user já passou per_user_limit", () => {
    const result = validateCouponEligibility(baseCoupon, { ...baseContext, userRedemptionCount: 1 });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("already_used");
  });

  it("rejeita quando tier não está em applies_to_tiers", () => {
    const result = validateCouponEligibility(
      { ...baseCoupon, applies_to_tiers: ["master"] },
      { ...baseContext, tier: "pro" },
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("tier_not_eligible");
  });

  it("rejeita quando audience não bate", () => {
    const result = validateCouponEligibility(
      { ...baseCoupon, applies_to_audience: ["doctor"] },
      { ...baseContext, audience: "patient" },
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("audience_not_eligible");
  });

  it("rejeita quando billing_period restrito não bate", () => {
    const result = validateCouponEligibility(
      { ...baseCoupon, applies_to_billing_period: "yearly" },
      { ...baseContext, billingPeriod: "monthly" },
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("billing_period_not_eligible");
  });

  it("aceita billing_period restrito quando bate", () => {
    const result = validateCouponEligibility(
      { ...baseCoupon, applies_to_billing_period: "yearly" },
      { ...baseContext, billingPeriod: "yearly" },
    );
    expect(result.ok).toBe(true);
  });
});
