import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { requireRoleApi } from '@/lib/auth/require';
import { getDoctorIdFromProfile } from '@/lib/rewards';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await requireRoleApi(['doctor', 'admin']);
  if (!auth.ok) return NextResponse.json({ error: 'unauthorized' }, { status: auth.status });

  const url = new URL(request.url);
  const type = url.searchParams.get('type'); // 'earnings' | 'redemptions' | null = both
  const limit = Math.min(Number(url.searchParams.get('limit') ?? 50), 100);

  const supabase = await createClient();
  const doctorId = await getDoctorIdFromProfile(supabase, auth.ctx.profile.id);
  if (!doctorId) return NextResponse.json({ earnings: [], redemptions: [] });

  const earningsRes = type !== 'redemptions'
    ? await supabase
        .from('doctor_rewards_earnings')
        .select('id, action, base_points, multiplier, effective_points, reference_id, created_at, metadata')
        .eq('doctor_id', doctorId)
        .order('created_at', { ascending: false })
        .limit(limit)
    : { data: [] };

  const redemptionsRes = type !== 'earnings'
    ? await supabase
        .from('doctor_rewards_redemptions')
        .select('id, reward, cost_points, status, expires_at, created_at, metadata')
        .eq('doctor_id', doctorId)
        .order('created_at', { ascending: false })
        .limit(limit)
    : { data: [] };

  return NextResponse.json({
    earnings: earningsRes.data ?? [],
    redemptions: redemptionsRes.data ?? [],
  });
}
