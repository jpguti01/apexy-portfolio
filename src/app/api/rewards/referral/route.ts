import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { requireRoleApi } from '@/lib/auth/require';
import { ensureDoctorRewardsRow, getDoctorIdFromProfile, isRewardsEnabled } from '@/lib/rewards';
import { getReferralStats } from '@/lib/rewards/referral';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireRoleApi(['doctor', 'admin']);
  if (!auth.ok) return NextResponse.json({ error: 'unauthorized' }, { status: auth.status });

  const enabled = await isRewardsEnabled();
  if (!enabled) {
    return NextResponse.json({ enabled: false });
  }

  const supabase = await createClient();
  const doctorId = await getDoctorIdFromProfile(supabase, auth.ctx.profile.id);
  if (!doctorId) return NextResponse.json({ enabled: true, stats: null });

  await ensureDoctorRewardsRow(doctorId);
  const stats = await getReferralStats(doctorId);
  return NextResponse.json({ enabled: true, stats });
}
