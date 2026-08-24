import 'server-only';
import { NextResponse } from 'next/server';
import { Webhook } from 'svix';
import { createAdminClient } from '@/lib/supabase/server';
import type { Json } from '@/types/database';

const RESEND_TYPE_MAP: Record<string, string> = {
  'email.sent': 'sent',
  'email.delivered': 'delivered',
  'email.bounced': 'bounced',
  'email.complained': 'complained',
  'email.opened': 'opened',
  'email.clicked': 'clicked',
  'email.delivery_delayed': 'failed',
  'email.failed': 'failed',
};

interface ResendWebhookPayload {
  type: string;
  data?: {
    email_id?: string;
    to?: string[];
    subject?: string;
    [key: string]: unknown;
  };
}

function getSecret(): string {
  const v = process.env.RESEND_WEBHOOK_SECRET;
  if (!v) throw new Error('RESEND_WEBHOOK_SECRET missing');
  return v.startsWith('v1,') ? v.slice('v1,'.length) : v;
}

export async function POST(req: Request): Promise<Response> {
  const rawBody = await req.text();
  const headers = {
    'svix-id': req.headers.get('svix-id') ?? req.headers.get('webhook-id') ?? '',
    'svix-timestamp':
      req.headers.get('svix-timestamp') ?? req.headers.get('webhook-timestamp') ?? '',
    'svix-signature':
      req.headers.get('svix-signature') ?? req.headers.get('webhook-signature') ?? '',
  };

  try {
    new Webhook(getSecret()).verify(rawBody, headers);
  } catch {
    return NextResponse.json({ error: 'invalid signature' }, { status: 401 });
  }

  const payload = JSON.parse(rawBody) as ResendWebhookPayload;
  const eventType = RESEND_TYPE_MAP[payload.type];
  if (!eventType) {
    return NextResponse.json({ ignored: payload.type }, { status: 200 });
  }

  const supabase = createAdminClient();
  await supabase.from('email_events').insert({
    resend_id: payload.data?.email_id ?? 'unknown',
    event_type: eventType,
    email_template: 'unknown',
    email_category: 'transactional',
    to_email: payload.data?.to?.[0] ?? 'unknown',
    subject: payload.data?.subject ?? null,
    metadata: (payload.data ?? {}) as Json,
  });

  return NextResponse.json({ ok: true });
}
