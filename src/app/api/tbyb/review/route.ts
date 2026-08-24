import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { requirePortal } from '@/lib/auth/require';
import { getSession, recordOutcome } from '@/lib/marketplace/tbyb';

const Body = z.object({
  session_id: z.string().uuid(),
  decision: z.enum(['approved', 'rejected']),
  doctor_note: z.string().max(1000).nullable().optional(),
});

export async function POST(req: Request) {
  const { profile } = await requirePortal('doctor');

  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch (e) {
    return NextResponse.json({ error: 'invalid_body', details: String(e) }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: doctor } = await supabase
    .from('doctors')
    .select('id')
    .eq('profile_id', profile.id)
    .maybeSingle();
  if (!doctor) return NextResponse.json({ error: 'no_doctor_row' }, { status: 412 });

  const admin = createAdminClient();
  const session = await getSession(admin, body.session_id);
  if (!session) return NextResponse.json({ error: 'session_not_found' }, { status: 404 });
  if (session.doctor_id !== doctor.id)
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  if (session.status !== 'review') {
    return NextResponse.json(
      { error: 'session_not_in_review', status: session.status },
      { status: 409 },
    );
  }

  try {
    await recordOutcome(admin, session.id, body.decision, body.doctor_note ?? null);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'failed' },
      { status: 500 },
    );
  }
}
