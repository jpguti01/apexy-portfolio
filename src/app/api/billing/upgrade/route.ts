import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { createBoletoCharge, createPixCharge } from "@/lib/abacatepay/client";
import { isValidCpf } from "@/lib/cpf";
import { effectiveTier, type Tier } from "@/lib/tiers";
import { previewCoupon, recordCouponRedemption } from "@/lib/coupons/apply-coupon";
import { COUNTRY_COOKIE, normalizeCountry } from "@/lib/geo/country";
import { resolveSubscriptionPrice } from "@/lib/pricing/catalog";

/**
 * Inicia upgrade de tier via PIX (cobrança one-off).
 * Webhook AbacatePay (`/api/webhooks/abacatepay`) confirma e atualiza
 * `patients.subscription_tier` quando o externalId começa com `sub_`.
 *
 * billing_period: 'monthly' (default) ou 'yearly' (com 17% off).
 *
 * Limitações conhecidas (v1):
 * - Renovação automática não implementada — após mês/ano, paciente recebe
 *   notificação proativa pra renovar.
 * - Sem proração ao trocar Pro→Master.
 */
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  let body: {
    tier?: "pro" | "master";
    billing_period?: "monthly" | "yearly";
    coupon_code?: string;
    payment_method?: "pix" | "boleto";
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_payload" }, { status: 400 });
  }

  if (body.tier !== "pro" && body.tier !== "master") {
    return NextResponse.json({ error: "Tier inválido." }, { status: 400 });
  }

  const billingPeriod: "monthly" | "yearly" =
    body.billing_period === "yearly" ? "yearly" : "monthly";

  const paymentMethod: "pix" | "boleto" =
    body.payment_method === "boleto" ? "boleto" : "pix";

  // Resolve perfil e paciente
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, name, cpf, phone, country")
    .eq("user_id", user.id)
    .single();

  if (!profile) return NextResponse.json({ error: "no_profile" }, { status: 404 });

  if (!profile.cpf || !isValidCpf(profile.cpf)) {
    return NextResponse.json(
      { error: "CPF do perfil inválido — atualize em Conta antes de continuar." },
      { status: 400 },
    );
  }
  if (!profile.phone) {
    return NextResponse.json(
      { error: "Telefone obrigatório — atualize em Conta antes de continuar." },
      { status: 400 },
    );
  }

  const phoneDigits = profile.phone.replace(/\D/g, "");
  if (phoneDigits.length < 10 || phoneDigits.length > 13) {
    return NextResponse.json(
      { error: "Telefone com formato inválido — atualize em Conta (precisa de DDD + número)." },
      { status: 400 },
    );
  }

  const { data: patient } = await supabase
    .from("patients")
    .select("id, subscription_tier, subscription_expires_at")
    .eq("profile_id", profile.id)
    .maybeSingle();

  if (!patient) return NextResponse.json({ error: "no_patient" }, { status: 404 });

  // Rate limit — bloqueia novo upgrade se já tem cobrança PENDING do MESMO
  // método nos últimos 10min. Permite trocar PIX↔boleto sem ficar travado.
  const recentCutoff = new Date(Date.now() - 10 * 60_000).toISOString();
  const { data: pendingRecent } = await supabase
    .from("payments")
    .select("id")
    .like("external_id", `sub_%_${patient.id}_%`)
    .eq("status", "pending")
    .eq("payment_method", paymentMethod)
    .gte("created_at", recentCutoff)
    .limit(1);

  if (pendingRecent && pendingRecent.length > 0) {
    return NextResponse.json(
      {
        error: "Você já tem uma cobrança em andamento. Aguarde a anterior expirar ou pagar antes de gerar outra.",
        code: "pending_charge_exists",
      },
      { status: 429 },
    );
  }

  const currentTier = effectiveTier(
    (patient.subscription_tier as Tier | null) ?? null,
    (patient as { subscription_expires_at?: string | null }).subscription_expires_at ?? null,
  );

  if (currentTier === body.tier) {
    return NextResponse.json({ error: "Você já está nesse tier ativo." }, { status: 400 });
  }
  if (currentTier === "master" && body.tier === "pro") {
    return NextResponse.json(
      { error: "Para fazer downgrade de Master pra Pro, contate suporte." },
      { status: 400 },
    );
  }

  const requestCountry =
    normalizeCountry(req.cookies.get(COUNTRY_COOKIE)?.value) ?? normalizeCountry(profile.country);
  const regionalPrice = resolveSubscriptionPrice({
    audience: "patient",
    tier: body.tier,
    period: billingPeriod,
    country: requestCountry,
  });
  const grossCents = regionalPrice.checkoutAmountCents;

  // Aplicar cupom se fornecido
  let couponId: string | null = null;
  let discountCents = 0;
  let finalCents = grossCents;
  if (body.coupon_code) {
    const admin = createAdminClient();
    const couponResult = await previewCoupon(admin, {
      code: body.coupon_code,
      profileId: profile.id,
      tier: body.tier,
      billingPeriod,
      audience: "patient",
      grossCents,
    });
    if (!couponResult.ok) {
      return NextResponse.json({ error: "Cupom inválido.", reason: couponResult.reason }, { status: 400 });
    }
    couponId = couponResult.couponId;
    discountCents = couponResult.discountCents;
    finalCents = couponResult.finalCents;
  }

  const amount = finalCents / 100;
  const externalId = `sub_${body.tier}_${patient.id}_${Date.now()}`;
  const description = `Apexy — ${body.tier === "master" ? "Master" : "Pro"} ${billingPeriod === "yearly" ? "(12 meses)" : "(1 mês)"}`;
  const customer = {
    name: profile.name ?? "Cliente Apexy",
    taxId: profile.cpf,
    email: user.email ?? "",
    cellphone: phoneDigits,
  };

  let chargeId: string;
  let chargeUrl: string;
  let chargeExpiresAt: string;
  let pixBrCode: string | null = null;
  let pixBrCodeBase64: string | null = null;
  let boletoBarcode: string | null = null;

  try {
    if (paymentMethod === "boleto") {
      const charge = await createBoletoCharge({
        amount,
        description,
        customer,
        externalId,
      });
      chargeId = charge.id;
      chargeUrl = charge.url;
      chargeExpiresAt = charge.expiresAt;
      boletoBarcode = charge.barCode;
    } else {
      const charge = await createPixCharge({
        amount,
        description,
        customer,
        externalId,
      });
      chargeId = charge.id;
      chargeUrl = charge.url;
      chargeExpiresAt = charge.expiresAt;
      pixBrCode = charge.brCode;
      pixBrCodeBase64 = charge.brCodeBase64;
    }
  } catch (err) {
    console.error("[billing/upgrade] AbacatePay error", err);
    return NextResponse.json(
      { error: "Erro ao gerar cobrança. Tente novamente em instantes." },
      { status: 502 },
    );
  }

  const { data: paymentRow, error: insertErr } = await supabase
    .from("payments")
    .insert({
      abacatepay_id: chargeId,
      abacatepay_link: chargeUrl,
      provider: "abacatepay",
      provider_payment_id: chargeId,
      provider_status: "pending",
      amount,
      status: "pending",
      external_id: externalId,
      billing_period: billingPeriod,
      payment_method: paymentMethod,
      customer_country: regionalPrice.requestedCountry,
      pricing_country: regionalPrice.pricingCountry,
      display_currency: regionalPrice.currency,
      display_amount_cents: regionalPrice.amountCents,
      checkout_currency: regionalPrice.checkoutCurrency,
      checkout_amount_cents: finalCents,
      ...(paymentMethod === "boleto"
        ? {
            boleto_url: chargeUrl,
            boleto_barcode: boletoBarcode,
            boleto_due_date: chargeExpiresAt,
          }
        : {
            pix_brcode: pixBrCode,
            pix_brcode_base64: pixBrCodeBase64,
          }),
    })
    .select("id")
    .maybeSingle();
  if (insertErr) {
    console.error("[billing/upgrade] payments insert failed", insertErr);
  }

  // Registra redemption se houver cupom
  if (couponId && paymentRow?.id) {
    const admin = createAdminClient();
    await recordCouponRedemption(admin, {
      couponId,
      profileId: profile.id,
      paymentId: paymentRow.id,
      tier: body.tier,
      billingPeriod,
      audience: "patient",
      grossCents,
      discountCents,
      finalCents,
    }).catch((err) => console.warn("[billing/upgrade] redemption insert failed", err));
  }

  return NextResponse.json({
    paymentId: chargeId,
    payment_method: paymentMethod,
    brCode: pixBrCode,
    brCodeBase64: pixBrCodeBase64,
    boletoBarcode,
    url: chargeUrl,
    expiresAt: chargeExpiresAt,
    billing_period: billingPeriod,
    gross_cents: grossCents,
    discount_cents: discountCents,
    final_cents: finalCents,
    customer_country: regionalPrice.requestedCountry,
    pricing_country: regionalPrice.pricingCountry,
    display_currency: regionalPrice.currency,
    display_amount_cents: regionalPrice.amountCents,
    checkout_currency: regionalPrice.checkoutCurrency,
    checkout_amount_cents: regionalPrice.checkoutAmountCents,
  });
}
