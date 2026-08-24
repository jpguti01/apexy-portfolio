import 'server-only';
import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';

export async function POST(req: Request): Promise<Response> {
  const body = (await req.json().catch(() => ({}))) as { token?: string };
  const token = (body.token ?? '').trim();
  if (!token) return NextResponse.json({ error: 'token required' }, { status: 400 });

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('email_preferences')
    .update({
      marketing_opted_in: false,
      marketing_opted_out_at: new Date().toISOString(),
    })
    .eq('unsubscribe_token', token)
    .select('user_id');

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data || data.length === 0)
    return NextResponse.json({ error: 'invalid token' }, { status: 404 });

  return NextResponse.json({ ok: true });
}
