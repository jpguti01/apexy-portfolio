import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';
import { resolveCurrentDoctorId } from '@/lib/academy/ownership';

export const dynamic = 'force-dynamic';

type Params = Promise<{ id: string }>;

/**
 * POST /api/agents/memorias-conflitos/[id]/revert
 *
 * Doctor reverte conflict resolution: traz a memória archived de volta
 * (archived_at=NULL) e marca o conflict como reverted_at=now().
 *
 * Use case: Apex archivou erroneamente uma memória que ainda era válida.
 */
export async function POST(_req: Request, { params }: { params: Params }): Promise<NextResponse> {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { data: profile } = await sb.from('profiles').select('role').eq('user_id', user.id).single();
  const role = (profile as { role?: string } | null)?.role;
  if (role !== 'doctor' && role !== 'admin') {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }
  const doctorId = await resolveCurrentDoctorId(sb, user.id);
  if (!doctorId && role !== 'admin') {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }

  const { id } = await params;
  const sbAny = untyped(sb);

  // Ownership check
  const conflictRes = await sbAny
    .from('apex_memory_conflicts')
    .select('id, doctor_id, archived_memory_id, reverted_at')
    .eq('id', id)
    .maybeSingle();
  const conflict = conflictRes.data as {
    id: string; doctor_id: string;
    archived_memory_id: string; reverted_at: string | null;
  } | null;
  if (!conflict) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  if (role === 'doctor' && conflict.doctor_id !== doctorId) {
    return NextResponse.json({ error: 'not_owner' }, { status: 403 });
  }
  if (conflict.reverted_at) {
    return NextResponse.json({ error: 'already_reverted' }, { status: 400 });
  }

  // Restore archived memory + mark conflict reverted
  const now = new Date().toISOString();
  const { error: memErr } = await sbAny.from('apex_patient_memory')
    .update({ archived_at: null })
    .eq('id', conflict.archived_memory_id);
  if (memErr) return NextResponse.json({ error: memErr.message }, { status: 500 });

  const { error: cfErr } = await sbAny.from('apex_memory_conflicts')
    .update({ reverted_at: now })
    .eq('id', id);
  if (cfErr) return NextResponse.json({ error: cfErr.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
