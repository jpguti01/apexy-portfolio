import { NextResponse, type NextRequest } from 'next/server';
import { requireRoleApi } from '@/lib/auth/require';
import { createClient } from '@/lib/supabase/server';

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireRoleApi(['doctor', 'admin', 'patient']);
  if (!auth.ok) return NextResponse.json({ error: 'unauthorized' }, { status: auth.status });

  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ error: 'session id inválido' }, { status: 400 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc('revoke_session', { target_session_id: id });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: 'Sessão não encontrada' }, { status: 404 });

  await supabase.from('apex_audit').insert({
    profile_id: auth.ctx.profile.id,
    scope: 'settings',
    tool_name: 'session_revoked',
    tool_input: { session_id: id },
    success: true,
  });

  return NextResponse.json({ ok: true });
}
