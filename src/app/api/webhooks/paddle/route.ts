import { createHash } from 'node:crypto';
import { type NextRequest, NextResponse } from 'next/server';
import { provisionPaidSubscription } from '@/lib/billing/provision-subscription';
import { parsePaddleCheckoutExternalId } from '@/lib/paddle/external-id';
import { verifyPaddleSignature } from '@/lib/paddle/verify-signature';
import { createAdminClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

interface PaddleWebhookBody {
  event_id: string;
  event_type: string;
  data: {
    id: string;
    status?: string | null;
    customer_id?: string | null;
    subscription_id?: string | null;
    transaction_id?: string | null;
    custom_data?: Record<string, unknown> | null;
    billing_period?: { starts_at?: string | null; ends_at?: string | null } | null;
    current_billing_period?: { starts_at?: string | null; ends_at?: string | null } | null;
  };
}

const HANDLED_TRANSACTION_EVENTS = new Set([
  'transaction.completed',
  'transaction.payment_failed',
  'transaction.past_due',
  'transaction.canceled',
]);

const HANDLED_SUBSCRIPTION_EVENTS = new Set([
  'subscription.created',
  'subscription.activated',
  'subscription.updated',
  'subscription.past_due',
  'subscription.paused',
  'subscription.canceled',
]);

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get('paddle-signature');
  const webhookSecret = process.env.PADDLE_WEBHOOK_SECRET;

  if (!verifyPaddleSignature({ rawBody, signatureHeader: signature, secret: webhookSecret })) {
    return NextResponse.json({ error: 'invalid_signature' }, { status: 401 });
  }

  let body: PaddleWebhookBody;
  try {
    body = JSON.parse(rawBody) as PaddleWebhookBody;
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  if (!body.event_id || !body.event_type || !body.data?.id) {
    return NextResponse.json({ error: 'invalid_event' }, { status: 400 });
  }

  const supabase = createAdminClient();
  const payloadHash = createHash('sha256').update(rawBody).digest('hex');

  const { error: idempotencyError } = await supabase
    .from('billing_webhook_events')
    .insert({
      provider: 'paddle',
      event_id: body.event_id,
      event_type: body.event_type,
      payload_hash: payloadHash,
      status: 'processing',
    });

  if (idempotencyError) {
    const code = (idempotencyError as { code?: string }).code;
    if (code === '23505') {
      const { data: existingEvent } = await supabase
        .from('billing_webhook_events')
        .select('status')
        .eq('provider', 'paddle')
        .eq('event_id', body.event_id)
        .maybeSingle();

      if (existingEvent?.status !== 'failed') {
        return NextResponse.json({ ok: true, skipped: 'already_processed' });
      }

      await supabase
        .from('billing_webhook_events')
        .update({ status: 'processing', processed_at: new Date().toISOString(), payload_hash: payloadHash })
        .eq('provider', 'paddle')
        .eq('event_id', body.event_id);
    } else {
      console.error('[paddle-webhook] idempotency insert failed', idempotencyError);
      return NextResponse.json({ error: 'idempotency_failed' }, { status: 500 });
    }
  }

  try {
    if (HANDLED_TRANSACTION_EVENTS.has(body.event_type)) {
      const result = await handleTransactionEvent(body);
      await markEventProcessed(supabase, body.event_id, result.ok ? 'processed' : 'failed');
      return result.response;
    }

    if (HANDLED_SUBSCRIPTION_EVENTS.has(body.event_type)) {
      const result = await handleSubscriptionEvent(body);
      await markEventProcessed(supabase, body.event_id, result.ok ? 'processed' : 'failed');
      return result.response;
    }

    await markEventProcessed(supabase, body.event_id, 'ignored');
    return NextResponse.json({ ok: true, skipped: body.event_type });
  } catch (err) {
    console.error('[paddle-webhook] handler failed', err);
    await markEventProcessed(supabase, body.event_id, 'failed');
    return NextResponse.json({ error: 'handler_failed' }, { status: 500 });
  }
}

async function markEventProcessed(
  supabase: ReturnType<typeof createAdminClient>,
  eventId: string,
  status: string,
) {
  await supabase
    .from('billing_webhook_events')
    .update({ status, processed_at: new Date().toISOString() })
    .eq('provider', 'paddle')
    .eq('event_id', eventId);
}

async function handleTransactionEvent(body: PaddleWebhookBody): Promise<{ ok: boolean; response: NextResponse }> {
  const supabase = createAdminClient();
  const transactionId = body.data.id;
  const nextStatus = body.event_type === 'transaction.completed'
    ? 'paid'
    : body.event_type === 'transaction.canceled'
      ? 'cancelled'
      : 'pending';

  const { data: payment, error: fetchError } = await supabase
    .from('payments')
    .select('id, status, external_id, billing_period, provider_payment_id')
    .eq('provider', 'paddle')
    .eq('provider_payment_id', transactionId)
    .maybeSingle();

  if (fetchError || !payment) {
    console.error('[paddle-webhook] payment lookup failed', { transactionId, fetchError });
    return { ok: false, response: NextResponse.json({ error: 'payment_not_found' }, { status: 404 }) };
  }

  const parsed = parsePaddleCheckoutExternalId(payment.external_id);
  if (!parsed) {
    return { ok: false, response: NextResponse.json({ error: 'invalid_external_id' }, { status: 409 }) };
  }

  const { data: updatedRows, error: updateError } = await supabase
    .from('payments')
    .update({
      status: nextStatus,
      provider_status: body.data.status ?? body.event_type,
      provider_customer_id: body.data.customer_id ?? null,
      provider_subscription_id: body.data.subscription_id ?? null,
      ...(nextStatus === 'paid' ? { paid_at: new Date().toISOString() } : {}),
      ...(body.data.billing_period?.starts_at ? { period_start: body.data.billing_period.starts_at } : {}),
      ...(body.data.billing_period?.ends_at ? { period_end: body.data.billing_period.ends_at } : {}),
    })
    .eq('id', payment.id)
    .eq('status', payment.status)
    .select('id');

  if (updateError) {
    console.error('[paddle-webhook] payment update failed', updateError);
    return { ok: false, response: NextResponse.json({ error: 'payment_update_failed' }, { status: 500 }) };
  }

  if (!updatedRows || updatedRows.length === 0) {
    return {
      ok: true,
      response: NextResponse.json({ ok: true, skipped: 'concurrent_processed', event: body.event_type }),
    };
  }

  if (nextStatus !== 'paid') {
    return NextResponseJsonOk({ event: body.event_type, paymentStatus: nextStatus });
  }

  const provision = await provisionPaidSubscription({
    supabase,
    audience: parsed.audience,
    ownerId: parsed.ownerId,
    tier: parsed.tier,
    billingPeriod: payment.billing_period === 'yearly' ? 'yearly' : 'monthly',
    provider: 'paddle',
    providerPaymentId: transactionId,
    paymentRowId: payment.id,
    currentPeriodEnd: body.data.billing_period?.ends_at ?? null,
  });

  if (!provision.ok) {
    return { ok: false, response: NextResponse.json({ error: provision.error }, { status: 500 }) };
  }

  return NextResponseJsonOk({
    event: body.event_type,
    paymentStatus: 'paid',
    kind: `${parsed.audience}_subscription`,
    tier: parsed.tier,
  });
}

async function handleSubscriptionEvent(body: PaddleWebhookBody): Promise<{ ok: boolean; response: NextResponse }> {
  const supabase = createAdminClient();
  const subscriptionId = body.data.id;
  const transactionId = body.data.transaction_id ?? null;

  if (transactionId) {
    await supabase
      .from('payments')
      .update({
        provider_subscription_id: subscriptionId,
        provider_status: body.data.status ?? body.event_type,
        ...(body.data.current_billing_period?.starts_at ? { period_start: body.data.current_billing_period.starts_at } : {}),
        ...(body.data.current_billing_period?.ends_at ? { period_end: body.data.current_billing_period.ends_at } : {}),
      })
      .eq('provider', 'paddle')
      .eq('provider_payment_id', transactionId);
  } else {
    await supabase
      .from('payments')
      .update({
        provider_status: body.data.status ?? body.event_type,
        ...(body.data.current_billing_period?.starts_at ? { period_start: body.data.current_billing_period.starts_at } : {}),
        ...(body.data.current_billing_period?.ends_at ? { period_end: body.data.current_billing_period.ends_at } : {}),
      })
      .eq('provider', 'paddle')
      .eq('provider_subscription_id', subscriptionId);
  }

  if (body.event_type === 'subscription.canceled' || body.event_type === 'subscription.past_due') {
    await supabase.from('admin_alerts').insert({
      kind: body.event_type === 'subscription.canceled'
        ? 'paddle_subscription_canceled'
        : 'paddle_subscription_past_due',
      severity: body.event_type === 'subscription.canceled' ? 'warning' : 'info',
      message: `Paddle ${body.event_type} para subscription ${subscriptionId}.`,
      payload: {
        provider: 'paddle',
        subscription_id: subscriptionId,
        transaction_id: transactionId,
        status: body.data.status,
      },
    });
  }

  return NextResponseJsonOk({ event: body.event_type, subscriptionId });
}

function NextResponseJsonOk(payload: Record<string, unknown>): { ok: true; response: NextResponse } {
  return { ok: true, response: NextResponse.json({ ok: true, ...payload }) };
}
