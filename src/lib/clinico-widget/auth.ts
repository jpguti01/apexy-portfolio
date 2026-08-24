import type { AdminSupabase } from './tools/types';

export function validateBearer(authHeader: string | null, secret: string): boolean {
  if (!secret) return false;
  if (!authHeader) return false;
  if (!authHeader.startsWith('Bearer ')) return false;
  return authHeader.slice(7) === secret;
}

export type ResolveResult =
  | { ok: true; role: 'doctor' | 'admin'; doctorId: string | null; profileId: string; userId: string }
  | { ok: false; reason: 'agent_unauthorized' | 'role_unauthorized' };

/**
 * Mapeia email do agente Chatwoot → user → profile → role.
 * Para doctor, também resolve doctor_id via doctors.profile_id.
 * Requer admin/service-role client (faz auth.admin.listUsers).
 */
export async function resolveAgent(email: string, supabase: AdminSupabase): Promise<ResolveResult> {
  if (!email) return { ok: false, reason: 'agent_unauthorized' };

  const { data: usersData, error: usersErr } = await supabase.auth.admin.listUsers();
  if (usersErr) return { ok: false, reason: 'agent_unauthorized' };

  const target = email.toLowerCase();
  const users = (usersData?.users ?? []) as Array<{ id: string; email?: string | null }>;
  const user = users.find((u) => (u.email ?? '').toLowerCase() === target) as
    | { id: string }
    | undefined;
  if (!user) return { ok: false, reason: 'agent_unauthorized' };

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, role')
    .eq('user_id', user.id)
    .maybeSingle();

  const prof = profile as { id: string; role: string } | null;
  if (!prof) return { ok: false, reason: 'agent_unauthorized' };

  if (prof.role !== 'doctor' && prof.role !== 'admin') {
    return { ok: false, reason: 'role_unauthorized' };
  }

  let doctorId: string | null = null;
  if (prof.role === 'doctor') {
    const { data: doc } = await supabase
      .from('doctors')
      .select('id')
      .eq('profile_id', prof.id)
      .maybeSingle();
    doctorId = (doc as { id: string } | null)?.id ?? null;
  }

  return {
    ok: true,
    role: prof.role,
    doctorId,
    profileId: prof.id,
    userId: user.id,
  };
}
