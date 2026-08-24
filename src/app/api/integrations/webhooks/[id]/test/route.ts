import { NextResponse } from 'next/server';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { requirePortal } from '@/lib/auth/require';
import { getDoctorIdFromProfile } from '@/lib/rewards';
import { signPayload } from '@/lib/integrations/webhooks';
import { validateWebhookUrl } from '@/lib/integrations/ssrf-guard';

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { profile } = await requirePortal('doctor');
  const supabase = await createClient();
  const doctorId = await getDoctorIdFromProfile(supabase, profile.id);
  if (!doctorId) return NextResponse.json({ error: 'forbidden' }, { status: 403 });

  const { data: sub } = await supabase
    .from('webhook_subscriptions')
    .select('*')
    .eq('id', id)
    .eq('doctor_id', doctorId)
    .maybeSingle();

  if (!sub) return NextResponse.json({ error: 'not_found' }, { status: 404 });

  // Defense-in-depth: revalida URL no momento do test (DNS pode ter mudado
  // ou sub foi criada antes do guard existir).
  const ssrfError = await validateWebhookUrl(sub.url);
  if (ssrfError) {
    return NextResponse.json({ error: ssrfError }, { status: 400 });
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const payload = {
    id: crypto.randomUUID(),
    event: 'test.ping',
    created_at: new Date().toISOString(),
    data: {
      message: 'Este é um payload de teste do Apexy. Se você recebeu isso, sua URL está respondendo.',
    },
  };
  const body = JSON.stringify(payload);
  const signature = signPayload(sub.secret, body, timestamp);

  let status: 'success' | 'failed' = 'failed';
  let httpStatus: number | null = null;
  let errorMsg: string | null = null;

  try {
    const res = await fetch(sub.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Apexy-Webhooks/1.0',
        'X-Apexy-Event': 'test.ping',
        'X-Apexy-Timestamp': String(timestamp),
        'X-Apexy-Signature': `t=${timestamp},v1=${signature}`,
      },
      body,
      signal: AbortSignal.timeout(10_000),
    });
    httpStatus = res.status;
    status = res.ok ? 'success' : 'failed';
    if (!res.ok) errorMsg = `HTTP ${res.status}`;
  } catch (err) {
    errorMsg = err instanceof Error ? err.message : 'unknown';
  }

  const admin = createAdminClient();
  await admin.from('webhook_deliveries').insert({
    subscription_id: sub.id,
    event: 'test.ping',
    payload: payload as never,
    status,
    http_status: httpStatus,
    error: errorMsg,
  });
  await admin
    .from('webhook_subscriptions')
    .update({ last_delivery_at: new Date().toISOString(), last_delivery_status: status })
    .eq('id', sub.id);

  return NextResponse.json({ status, http_status: httpStatus, error: errorMsg });
}
