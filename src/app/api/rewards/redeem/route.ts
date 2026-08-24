import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { requireRoleApi } from '@/lib/auth/require';
import {
  REDEEM_CONFIG,
  getDoctorIdFromProfile,
  redeemReward,
  type RedeemReward,
} from '@/lib/rewards';

export const dynamic = 'force-dynamic';

const FEATURE_FLAG_KEY = 'doctor_rewards_enabled';

export async function POST(request: Request) {
  const auth = await requireRoleApi(['doctor']);
  if (!auth.ok) return NextResponse.json({ error: 'unauthorized' }, { status: auth.status });

  const supabase = await createClient();

  // Feature flag check — se rewards desligado, retorna 403
  const { data: flag } = await supabase
    .from('feature_flags')
    .select('enabled_globally')
    .eq('key', FEATURE_FLAG_KEY)
    .maybeSingle();
  if (!flag?.enabled_globally) {
    return NextResponse.json(
      { error: 'feature_disabled', message: 'Programa de fidelidade ainda não está disponível.' },
      { status: 403 },
    );
  }

  let body: { reward?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid_body' }, { status: 400 });
  }

  if (!body.reward || !(body.reward in REDEEM_CONFIG)) {
    return NextResponse.json({ error: 'invalid_reward' }, { status: 400 });
  }

  const doctorId = await getDoctorIdFromProfile(supabase, auth.ctx.profile.id);
  if (!doctorId) return NextResponse.json({ error: 'no_doctor_row' }, { status: 404 });

  const result = await redeemReward({
    doctorId,
    reward: body.reward as RedeemReward,
  });

  if (!result.ok) {
    const status = result.reason === 'insufficient_points' ? 402 : 400;
    return NextResponse.json(result, { status });
  }

  return NextResponse.json(result);
}
