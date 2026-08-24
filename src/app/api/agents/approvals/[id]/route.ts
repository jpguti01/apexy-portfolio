import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';
import { resolveCurrentDoctorId } from '@/lib/academy/ownership';
import { approveApproval, rejectApproval } from '@/lib/agents/approvals';
import { sendApproval } from '@/lib/agents/send-on-approve';

export const dynamic = 'force-dynamic';

type Params = Promise<{ id: string }>;

async function requireDoctorOwnership(req: Request, params: Params): Promise<
  | { ok: false; status: number; error: string }
  | { ok: true; sb: Awaited<ReturnType<typeof createClient>>; id: string; doctorId: string }
> {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return { ok: false, status: 401, error: 'unauthorized' };
  const { data: profile } = await sb.from('profiles').select('role').eq('user_id', user.id).single();
  const role = (profile as { role?: string } | null)?.role;
  if (role !== 'doctor' && role !== 'admin') return { ok: false, status: 403, error: 'forbidden' };

  const { id } = await params;
  const doctorId = await resolveCurrentDoctorId(sb, user.id);
  if (!doctorId && role !== 'admin') return { ok: false, status: 403, error: 'forbidden' };

  // Ownership check
  if (role === 'doctor' && doctorId) {
    const sbAny = untyped(sb);
    const row = await sbAny.from('agent_approvals').select('doctor_id').eq('id', id).maybeSingle();
    const approval = row.data as { doctor_id: string } | null;
    if (!approval || approval.doctor_id !== doctorId) {
      return { ok: false, status: 403, error: 'not_owner' };
    }
  }

  return { ok: true, sb, id, doctorId: doctorId ?? '' };
}

export async function POST(req: Request, ctx: { params: Params }): Promise<NextResponse> {
  const auth = await requireDoctorOwnership(req, ctx.params);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  let body: { action?: 'approve' | 'reject'; editedText?: string; reason?: string };
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: 'invalid body' }, { status: 400 }); }

  if (body.action === 'approve') {
    const result = await approveApproval(auth.sb as never, auth.id, body.editedText);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 500 });

    // Dispara envio real (WhatsApp via Evolution + AbacatePay link p/ cobranca)
    const sendResult = await sendApproval(auth.sb as never, auth.id);

    return NextResponse.json({
      ok: true,
      status: body.editedText ? 'edited' : 'approved',
      sent: sendResult.ok,
      sentMessageId: sendResult.ok ? sendResult.sentMessageId : undefined,
      chargeId: sendResult.ok ? sendResult.chargeId : undefined,
      sendError: !sendResult.ok ? sendResult.error : undefined,
    });
  }

  if (body.action === 'reject') {
    const result = await rejectApproval(auth.sb as never, auth.id, body.reason);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 500 });
    return NextResponse.json({ ok: true, status: 'rejected' });
  }

  return NextResponse.json({ error: 'action must be approve|reject' }, { status: 400 });
}
