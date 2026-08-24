import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/server';
import { createClient } from '@/lib/supabase/server';
import { requireRoleApi } from '@/lib/auth/require';
import { getDoctorIdFromProfile, isRewardsEnabled } from '@/lib/rewards';

export const dynamic = 'force-dynamic';

const bodySchema = z.object({ enabled: z.boolean() });

export async function POST(request: Request) {
  const auth = await requireRoleApi(['doctor']);
  if (!auth.ok) return NextResponse.json({ error: 'unauthorized' }, { status: auth.status });

  if (!(await isRewardsEnabled())) {
    return NextResponse.json({ error: 'feature_disabled' }, { status: 403 });
  }

  let raw: unknown;
  try { raw = await request.json(); } catch { return NextResponse.json({ error: 'invalid_body' }, { status: 400 }); }
  const parsed = bodySchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: 'validation_failed' }, { status: 400 });

  const supabase = await createClient();
  const doctorId = await getDoctorIdFromProfile(supabase, auth.ctx.profile.id);
  if (!doctorId) return NextResponse.json({ error: 'no_doctor_row' }, { status: 404 });

  const admin = createAdminClient();
  const { error } = await admin
    .from('doctor_rewards')
    .update({ auto_freeze_enabled: parsed.data.enabled })
    .eq('doctor_id', doctorId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, enabled: parsed.data.enabled });
}
