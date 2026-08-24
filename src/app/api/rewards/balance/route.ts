import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { requireRoleApi } from '@/lib/auth/require';
import { getCurrentDoctorTier } from '@/lib/tiers';
import {
  ensureDoctorRewardsRow,
  getRewardsBalance,
  getDoctorIdFromProfile,
  isRewardsEnabled,
  processPassiveRewards,
} from '@/lib/rewards';
import { getStreakInfo } from '@/lib/rewards/login-streak';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireRoleApi(['doctor', 'admin']);
  if (!auth.ok) return NextResponse.json({ error: 'unauthorized' }, { status: auth.status });

  const enabled = await isRewardsEnabled();
  if (!enabled) {
    return NextResponse.json({ enabled: false, reason: 'feature_disabled' });
  }

  const supabase = await createClient();
  const doctorId = await getDoctorIdFromProfile(supabase, auth.ctx.profile.id);
  if (!doctorId) {
    // Admin sem doctor row: retorna estado vazio
    return NextResponse.json({ enabled: true, balance: null, reason: 'no_doctor_row' });
  }

  // Garante que tem row em doctor_rewards (cria com 0 pts no primeiro acesso)
  await ensureDoctorRewardsRow(doctorId);

  // Lazy passive rewards: streak/loyalty/missions/login_streak checados sem cron
  const passive = await processPassiveRewards(doctorId);

  const tier = await getCurrentDoctorTier(supabase);
  const [balance, streak] = await Promise.all([
    getRewardsBalance(doctorId, tier),
    getStreakInfo(doctorId),
  ]);

  return NextResponse.json({
    enabled: true,
    balance,
    tier,
    streak,
    loginStreakBonus: passive.loginStreakBonus,
    missionsCompleted: passive.missionsCompleted,
    achievementsUnlocked: passive.achievementsUnlocked,
    freezeConsumed: passive.freezeConsumed, // ← streak salvo por freeze nessa sessão
  });
}
