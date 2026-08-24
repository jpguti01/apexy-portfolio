import { NextRequest, NextResponse } from 'next/server';
import { createPaddleTransaction } from '@/lib/paddle/client';
import { formatPaddleCheckoutExternalId } from '@/lib/paddle/external-id';
import { getPaddlePriceEnvKey, getPaddlePriceId } from '@/lib/paddle/prices';
import { COUNTRY_COOKIE, normalizeCountry } from '@/lib/geo/country';
import { resolveSubscriptionPrice, type BillingPeriod, type PaidTier, type PricingAudience } from '@/lib/pricing/catalog';
import { createClient } from '@/lib/supabase/server';
import { effectiveTier, type Tier } from '@/lib/tiers';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  let body: {
    audience?: PricingAudience;
    tier?: PaidTier;
    billing_period?: BillingPeriod;
    payment_method?: 'card' | 'pix' | 'boleto';
    coupon_code?: string;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'invalid_payload' }, { status: 400 });
  }

  if (body.audience !== 'patient' && body.audience !== 'doctor') {
    return NextResponse.json({ error: 'Audience invalido.' }, { status: 400 });
  }
  if (body.tier !== 'pro' && body.tier !== 'master') {
    return NextResponse.json({ error: 'Tier invalido.' }, { status: 400 });
  }
  if (body.payment_method && body.payment_method !== 'card') {
    return NextResponse.json(
      { error: 'Use as rotas brasileiras de PIX/boleto para esse metodo.' },
      { status: 400 },
    );
  }
  if (body.coupon_code) {
    return NextResponse.json(
      { error: 'Cupons no checkout internacional entram na proxima etapa.' },
      { status: 400 },
    );
  }

  const billingPeriod: BillingPeriod = body.billing_period === 'yearly' ? 'yearly' : 'monthly';

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, name, country')
    .eq('user_id', user.id)
    .single();

  if (!profile) return NextResponse.json({ error: 'no_profile' }, { status: 404 });

  const ownerResult = body.audience === 'doctor'
    ? await supabase
        .from('doctors')
        .select('id, subscription_tier, subscription_expires_at')
        .eq('profile_id', profile.id)
        .maybeSingle()
    : await supabase
        .from('patients')
        .select('id, subscription_tier, subscription_expires_at')
        .eq('profile_id', profile.id)
        .maybeSingle();

  const owner = ownerResult.data;
  if (!owner) {
    return NextResponse.json(
      { error: body.audience === 'doctor' ? 'no_doctor' : 'no_patient' },
      { status: 404 },
    );
  }

  const currentTier = effectiveTier(
    (owner.subscription_tier as Tier | null) ?? null,
    owner.subscription_expires_at ?? null,
  );

  if (currentTier === body.tier) {
    return NextResponse.json({ error: 'Voce ja esta nesse tier ativo.' }, { status: 400 });
  }
  if (currentTier === 'master' && body.tier === 'pro') {
    return NextResponse.json(
      { error: 'Para fazer downgrade de Master pra Pro, contate suporte.' },
      { status: 400 },
    );
  }

  const recentCutoff = new Date(Date.now() - 10 * 60_000).toISOString();
  const { data: pendingRecent } = await supabase
    .from('payments')
    .select(
      'provider_payment_id, provider_checkout_url, customer_country, pricing_country, display_currency, display_amount_cents, checkout_currency, checkout_amount_cents',
    )
    .like('external_id', `paddle_${body.audience}_${body.tier}_${owner.id}_%`)
    .eq('provider', 'paddle')
    .eq('payment_method', 'card')
    .eq('status', 'pending')
    .gte('created_at', recentCutoff)
    .order('created_at', { ascending: false })
    .limit(1);

  const recentCheckout = pendingRecent?.[0];
  if (recentCheckout?.provider_payment_id) {
    return NextResponse.json({
      provider: 'paddle',
      paymentId: recentCheckout.provider_payment_id,
      transactionId: recentCheckout.provider_payment_id,
      payment_method: 'card',
      url: recentCheckout.provider_checkout_url ?? null,
      reused: true,
      customer_country: recentCheckout.customer_country,
      pricing_country: recentCheckout.pricing_country,
      display_currency: recentCheckout.display_currency,
      display_amount_cents: recentCheckout.display_amount_cents,
      checkout_currency: recentCheckout.checkout_currency,
      checkout_amount_cents: recentCheckout.checkout_amount_cents,
    });
  }

  const priceId = getPaddlePriceId({
    audience: body.audience,
    tier: body.tier,
    period: billingPeriod,
  });

  if (!priceId) {
    return NextResponse.json(
      {
        error: 'Paddle price ID nao configurado.',
        env: getPaddlePriceEnvKey({
          audience: body.audience,
          tier: body.tier,
          period: billingPeriod,
        }),
      },
      { status: 503 },
    );
  }

  const requestCountry =
    normalizeCountry(req.cookies.get(COUNTRY_COOKIE)?.value) ?? normalizeCountry(profile.country);
  const regionalPrice = resolveSubscriptionPrice({
    audience: body.audience,
    tier: body.tier,
    period: billingPeriod,
    country: requestCountry,
  });
  const externalId = formatPaddleCheckoutExternalId({
    audience: body.audience,
    tier: body.tier,
    ownerId: owner.id,
  });

  let transaction;
  try {
    transaction = await createPaddleTransaction({
      priceId,
      currencyCode: regionalPrice.currency,
      customData: {
        external_id: externalId,
        profile_id: profile.id,
        user_id: user.id,
        owner_id: owner.id,
        audience: body.audience,
        tier: body.tier,
        billing_period: billingPeriod,
        country: regionalPrice.requestedCountry,
        pricing_country: regionalPrice.pricingCountry,
      },
    });
  } catch (err) {
    console.error('[billing/checkout] Paddle transaction error', err);
    return NextResponse.json(
      { error: 'Erro ao iniciar checkout internacional. Confira as chaves do Paddle.' },
      { status: 502 },
    );
  }

  const { data: paymentRow, error: insertErr } = await supabase
    .from('payments')
    .insert({
      amount: regionalPrice.amountCents / 100,
      status: 'pending',
      external_id: externalId,
      billing_period: billingPeriod,
      payment_method: 'card',
      provider: 'paddle',
      provider_payment_id: transaction.id,
      provider_checkout_url: transaction.checkout?.url ?? null,
      provider_customer_id: transaction.customer_id,
      provider_subscription_id: transaction.subscription_id,
      provider_status: transaction.status,
      customer_country: regionalPrice.requestedCountry,
      pricing_country: regionalPrice.pricingCountry,
      display_currency: regionalPrice.currency,
      display_amount_cents: regionalPrice.amountCents,
      checkout_currency: regionalPrice.currency,
      checkout_amount_cents: regionalPrice.amountCents,
    })
    .select('id')
    .maybeSingle();

  if (insertErr) {
    console.error('[billing/checkout] payments insert failed', insertErr);
    return NextResponse.json({ error: 'Erro ao salvar checkout.' }, { status: 500 });
  }

  return NextResponse.json({
    provider: 'paddle',
    paymentId: transaction.id,
    transactionId: transaction.id,
    payment_method: 'card',
    url: transaction.checkout?.url ?? null,
    paymentRowId: paymentRow?.id ?? null,
    customer_country: regionalPrice.requestedCountry,
    pricing_country: regionalPrice.pricingCountry,
    display_currency: regionalPrice.currency,
    display_amount_cents: regionalPrice.amountCents,
    checkout_currency: regionalPrice.currency,
    checkout_amount_cents: regionalPrice.amountCents,
  });
}
