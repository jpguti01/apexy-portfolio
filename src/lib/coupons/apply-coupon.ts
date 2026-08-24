import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import {
  calculateDiscount,
  validateCouponEligibility,
  type CouponRow,
  type CouponContext,
  type Audience,
  type Tier,
  type BillingPeriod,
} from "./validate-coupon";

type AdminClient = SupabaseClient<Database>;

export interface ApplyCouponArgs {
  code: string;
  profileId: string;
  tier: Tier;
  billingPeriod: BillingPeriod;
  audience: Audience;
  grossCents: number;
}

export type ApplyCouponResult =
  | {
      ok: true;
      couponId: string;
      code: string;
      discountCents: number;
      finalCents: number;
    }
  | {
      ok: false;
      reason: string;
    };

/**
 * Resolve coupon por código + valida elegibilidade + retorna desconto calculado.
 * Não cria redemption ainda — caller faz após cobrança ser inserida.
 */
export async function previewCoupon(
  supabase: AdminClient,
  args: ApplyCouponArgs,
): Promise<ApplyCouponResult> {
  const code = args.code.trim().toUpperCase();
  if (!code) return { ok: false, reason: "not_found" };

  const { data: coupon } = await supabase
    .from("coupons")
    .select("*")
    .eq("code", code)
    .maybeSingle();

  if (!coupon) return { ok: false, reason: "not_found" };

  // Conta redemptions desse user pra esse cupom
  const { count: userCount } = await supabase
    .from("coupon_redemptions")
    .select("*", { count: "exact", head: true })
    .eq("coupon_id", coupon.id)
    .eq("profile_id", args.profileId);

  const ctx: CouponContext = {
    tier: args.tier,
    billingPeriod: args.billingPeriod,
    audience: args.audience,
    grossCents: args.grossCents,
    userRedemptionCount: userCount ?? 0,
  };

  const eligibility = validateCouponEligibility(coupon as CouponRow, ctx);
  if (!eligibility.ok) return { ok: false, reason: eligibility.reason };

  const discount = calculateDiscount(coupon as CouponRow, args.grossCents);

  return {
    ok: true,
    couponId: coupon.id,
    code: coupon.code,
    discountCents: discount.discountCents,
    finalCents: discount.finalCents,
  };
}

export interface RecordRedemptionArgs {
  couponId: string;
  profileId: string;
  paymentId: string;
  tier: Tier;
  billingPeriod: BillingPeriod;
  audience: Audience;
  grossCents: number;
  discountCents: number;
  finalCents: number;
}

export async function recordCouponRedemption(
  supabase: AdminClient,
  args: RecordRedemptionArgs,
): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.from("coupon_redemptions").insert({
    coupon_id: args.couponId,
    profile_id: args.profileId,
    payment_id: args.paymentId,
    tier: args.tier,
    billing_period: args.billingPeriod,
    audience: args.audience,
    gross_amount_cents: args.grossCents,
    discount_amount_cents: args.discountCents,
    final_amount_cents: args.finalCents,
  });

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
