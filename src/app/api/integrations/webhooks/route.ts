import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { requirePortal } from '@/lib/auth/require';
import { getDoctorIdFromProfile } from '@/lib/rewards';
import { generateWebhookSecret, WEBHOOK_EVENTS } from '@/lib/integrations/webhooks';
import { validateWebhookUrl } from '@/lib/integrations/ssrf-guard';

const VALID_EVENTS = WEBHOOK_EVENTS.map((e) => e.value) as readonly string[];

export async function GET() {
  const { profile } = await requirePortal('doctor');
  const supabase = await createClient();
  const doctorId = await getDoctorIdFromProfile(supabase, profile.id);
  if (!doctorId) return NextResponse.json({ subscriptions: [] });

  // Nunca retornamos secret em GET: ele aparece apenas na criacao ou rotacao.
  const { data } = await supabase
    .from('webhook_subscriptions')
    .select('id, url, events, active, last_delivery_at, last_delivery_status, created_at')
    .eq('doctor_id', doctorId)
    .order('created_at', { ascending: false });

  return NextResponse.json({ subscriptions: data ?? [] });
}

export async function POST(req: NextRequest) {
  const { profile } = await requirePortal('doctor');
  const supabase = await createClient();
  const doctorId = await getDoctorIdFromProfile(supabase, profile.id);
  if (!doctorId) return NextResponse.json({ error: 'doctor_required' }, { status: 400 });

  let body: { url?: string; events?: string[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'invalid_payload' }, { status: 400 });
  }

  const url = body.url?.trim();
  if (!url || !/^https:\/\/.+/.test(url)) {
    return NextResponse.json({ error: 'URL deve começar com https://' }, { status: 400 });
  }

  const ssrfError = await validateWebhookUrl(url);
  if (ssrfError) {
    return NextResponse.json({ error: ssrfError }, { status: 400 });
  }

  const events = (body.events ?? []).filter((e) => VALID_EVENTS.includes(e));
  if (events.length === 0) {
    return NextResponse.json({ error: 'Selecione pelo menos um evento.' }, { status: 400 });
  }

  const secret = generateWebhookSecret();
  const { data, error } = await supabase
    .from('webhook_subscriptions')
    .insert({ doctor_id: doctorId, url, events, secret, active: true })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ subscription: data });
}
