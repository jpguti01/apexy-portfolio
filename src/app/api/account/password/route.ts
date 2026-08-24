import { NextResponse, type NextRequest } from 'next/server';
import { requireRoleApi } from '@/lib/auth/require';
import { createClient } from '@/lib/supabase/server';
import { checkPasswordPolicy } from '@/lib/security/password-policy';

export async function POST(request: NextRequest) {
  const auth = await requireRoleApi(['doctor', 'admin', 'patient']);
  if (!auth.ok) return NextResponse.json({ error: 'unauthorized' }, { status: auth.status });

  let body: { current?: string; next?: string };
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: 'JSON inválido' }, { status: 400 });
  }

  const current = body.current?.trim() ?? '';
  const next = body.next?.trim() ?? '';

  const passwordPolicy = await checkPasswordPolicy(next);
  if (!passwordPolicy.ok) {
    return NextResponse.json({ error: passwordPolicy.code }, { status: 422 });
  }
  if (current === next) {
    return NextResponse.json({ error: 'Nova senha deve ser diferente da atual' }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.email) return NextResponse.json({ error: 'Sessão inválida' }, { status: 401 });

  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: user.email, password: current,
  });
  if (signInError) {
    return NextResponse.json({ error: 'Senha atual incorreta' }, { status: 401 });
  }

  const { error: updErr } = await supabase.auth.updateUser({ password: next });
  if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 });

  await supabase.from('apex_audit').insert({
    profile_id: auth.ctx.profile.id,
    scope: 'settings',
    tool_name: 'password_changed',
    tool_input: {},
    success: true,
  });

  return NextResponse.json({ ok: true });
}
