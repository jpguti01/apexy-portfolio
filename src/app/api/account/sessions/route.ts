import { NextResponse } from 'next/server';
import { requireRoleApi } from '@/lib/auth/require';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  const auth = await requireRoleApi(['doctor', 'admin', 'patient']);
  if (!auth.ok) return NextResponse.json({ error: 'unauthorized' }, { status: auth.status });

  const supabase = await createClient();
  const { data, error } = await supabase.rpc('list_my_sessions');
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ sessions: data ?? [] });
}

export async function DELETE() {
  const auth = await requireRoleApi(['doctor', 'admin', 'patient']);
  if (!auth.ok) return NextResponse.json({ error: 'unauthorized' }, { status: auth.status });

  const supabase = await createClient();
  const { data, error } = await supabase.rpc('revoke_other_sessions');
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await supabase.from('apex_audit').insert({
    profile_id: auth.ctx.profile.id,
    scope: 'settings',
    tool_name: 'sessions_revoked_others',
    tool_input: { count: data ?? 0 },
    success: true,
  });

  return NextResponse.json({ ok: true, revoked: data ?? 0 });
}
