import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { previewCoupon } from "@/lib/coupons/apply-coupon";
import { translateRejectReason } from "@/lib/coupons/validate-coupon";
import { COUNTRY_COOKIE, normalizeCountry } from "@/lib/geo/country";
import { resolveSubscriptionPrice } from "@/lib/pricing/catalog";

/**
 * Preview de cupom no checkout — antes de gerar PIX.
 * Não cria redemption (isso só rola após payment confirmar via webhook).
 *
 * Body: { code, tier, billing_period, audience }
 */
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  let body: {
    code?: string;
    tier?: "pro" | "master";
    billing_period?: "monthly" | "yearly";
    audience?: "patient" | "doctor";
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_payload" }, { status: 400 });
  }

  if (!body.code || !body.tier || !body.audience) {
    return NextResponse.json({ error: "missing_params" }, { status: 400 });
  }

  if (body.tier !== "pro" && body.tier !== "master") {
    return NextResponse.json({ error: "invalid_tier" }, { status: 400 });
  }

  if (body.audience !== "patient" && body.audience !== "doctor") {
    return NextResponse.json({ error: "invalid_audience" }, { status: 400 });
  }

  const billingPeriod: "monthly" | "yearly" =
    body.billing_period === "yearly" ? "yearly" : "monthly";

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, country")
    .eq("user_id", user.id)
    .single();
  if (!profile) return NextResponse.json({ error: "no_profile" }, { status: 404 });

  const requestCountry =
    normalizeCountry(req.cookies.get(COUNTRY_COOKIE)?.value) ?? normalizeCountry(profile.country);
  const regionalPrice = resolveSubscriptionPrice({
    audience: body.audience,
    tier: body.tier,
    period: billingPeriod,
    country: requestCountry,
  });
  const grossCents = regionalPrice.checkoutAmountCents;

  const admin = createAdminClient();
  const result = await previewCoupon(admin, {
    code: body.code,
    profileId: profile.id,
    tier: body.tier,
    billingPeriod,
    audience: body.audience,
    grossCents,
  });

  if (!result.ok) {
    return NextResponse.json(
      {
        ok: false,
        reason: result.reason,
        message: translateRejectReason(result.reason),
      },
      { status: 200 }, // 200 com ok:false pra UI mostrar mensagem amigável
    );
  }

  return NextResponse.json({
    ok: true,
    coupon_id: result.couponId,
    code: result.code,
    gross_cents: grossCents,
    discount_cents: result.discountCents,
    final_cents: result.finalCents,
    customer_country: regionalPrice.requestedCountry,
    pricing_country: regionalPrice.pricingCountry,
    display_currency: regionalPrice.currency,
    display_amount_cents: regionalPrice.amountCents,
    checkout_currency: regionalPrice.checkoutCurrency,
    checkout_amount_cents: regionalPrice.checkoutAmountCents,
  });
}
