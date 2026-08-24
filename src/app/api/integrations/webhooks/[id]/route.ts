import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { requirePortal } from '@/lib/auth/require';
import { getDoctorIdFromProfile } from '@/lib/rewards';
import { generateWebhookSecret, WEBHOOK_EVENTS } from '@/lib/integrations/webhooks';
import { validateWebhookUrl } from '@/lib/integrations/ssrf-guard';
import type { TablesUpdate } from '@/types/database';

const VALID_EVENTS = WEBHOOK_EVENTS.map((e) => e.value) as readonly string[];

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { profile } = await requirePortal('doctor');
  const supabase = await createClient();
  const doctorId = await getDoctorIdFromProfile(supabase, profile.id);
  if (!doctorId) return NextResponse.json({ error: 'forbidden' }, { status: 403 });

  let body: { url?: string; events?: string[]; active?: boolean; rotate_secret?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'invalid_payload' }, { status: 400 });
  }

  const updates: TablesUpdate<'webhook_subscriptions'> = {};
  if (typeof body.active === 'boolean') updates.active = body.active;
  const rotatedSecret = body.rotate_secret ? generateWebhookSecret() : null;
  if (rotatedSecret) updates.secret = rotatedSecret;
  if (typeof body.url === 'string') {
    const trimmed = body.url.trim();
    if (!/^https:\/\/.+/.test(trimmed)) {
      return NextResponse.json({ error: 'URL deve começar com https://' }, { status: 400 });
    }
    const ssrfError = await validateWebhookUrl(trimmed);
    if (ssrfError) {
      return NextResponse.json({ error: ssrfError }, { status: 400 });
    }
    updates.url = trimmed;
  }
  if (Array.isArray(body.events)) {
    const evs = body.events.filter((e) => VALID_EVENTS.includes(e));
    if (evs.length === 0) {
      return NextResponse.json({ error: 'Selecione pelo menos um evento.' }, { status: 400 });
    }
    updates.events = evs;
  }
  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: 'nothing_to_update' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('webhook_subscriptions')
    .update(updates)
    .eq('id', id)
    .eq('doctor_id', doctorId)
    .select('id');

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data || data.length === 0) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }
  return NextResponse.json(rotatedSecret ? { ok: true, secret: rotatedSecret } : { ok: true });
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { profile } = await requirePortal('doctor');
  const supabase = await createClient();
  const doctorId = await getDoctorIdFromProfile(supabase, profile.id);
  if (!doctorId) return NextResponse.json({ error: 'forbidden' }, { status: 403 });

  const { data, error } = await supabase
    .from('webhook_subscriptions')
    .delete()
    .eq('id', id)
    .eq('doctor_id', doctorId)
    .select('id');

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data || data.length === 0) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
