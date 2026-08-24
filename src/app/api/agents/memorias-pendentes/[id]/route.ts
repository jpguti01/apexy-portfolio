import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';
import { resolveCurrentDoctorId } from '@/lib/academy/ownership';

export const dynamic = 'force-dynamic';

type Params = Promise<{ id: string }>;

/**
 * POST /api/agents/memorias-pendentes/[id]
 *
 * Body: { action: 'approve' | 'reject', edited_content?: string }
 *
 * Doctor revisa memory auto-extracted pendente.
 * - approve → review_status='approved' (visível pro Apex)
 * - approve + edited_content → review_status='approved' + content atualizado
 * - reject → archived_at + review_status='rejected' (some)
 */
export async function POST(req: Request, { params }: { params: Params }): Promise<NextResponse> {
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
  let body: { action?: 'approve' | 'reject'; edited_content?: string };
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: 'invalid body' }, { status: 400 }); }

  const sbAny = untyped(sb);

  // Ownership: doctor só edita próprias memórias
  if (role === 'doctor' && doctorId) {
    const row = await sbAny.from('apex_patient_memory')
      .select('doctor_id, review_status')
      .eq('id', id)
      .maybeSingle();
    const memory = row.data as { doctor_id: string; review_status: string } | null;
    if (!memory) return NextResponse.json({ error: 'not_found' }, { status: 404 });
    if (memory.doctor_id !== doctorId) {
      return NextResponse.json({ error: 'not_owner' }, { status: 403 });
    }
    if (memory.review_status !== 'pending') {
      return NextResponse.json({ error: 'not_pending' }, { status: 400 });
    }
  }

  if (body.action === 'approve') {
    const update: Record<string, unknown> = { review_status: 'approved' };
    if (body.edited_content && body.edited_content.trim().length >= 8) {
      update.content = body.edited_content.trim().slice(0, 1000);
    }
    const { error } = await sbAny.from('apex_patient_memory').update(update).eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, status: 'approved' });
  }

  if (body.action === 'reject') {
    const { error } = await sbAny.from('apex_patient_memory').update({
      review_status: 'rejected',
      archived_at: new Date().toISOString(),
    }).eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, status: 'rejected' });
  }

  return NextResponse.json({ error: 'action must be approve|reject' }, { status: 400 });
}
