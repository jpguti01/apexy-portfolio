import { redirect } from "next/navigation";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { requirePortal } from "@/lib/auth/require";
import {
  ensureDoctorRewardsRow,
  getDoctorIdFromProfile,
  getRewardsBalance,
  getWeeklyMissions,
  isRewardsEnabled,
  processPassiveRewards,
} from "@/lib/rewards";
import { getReferralStats } from "@/lib/rewards/referral";
import { getFeaturedBanner } from "@/lib/rewards/campaigns";
import { getDoctorAchievements } from "@/lib/rewards/achievements";
import { getStreakInfo } from "@/lib/rewards/login-streak";
import { getCurrentDoctorTier } from "@/lib/tiers";
import { RewardsDashboard } from "@/components/rewards/rewards-dashboard";

export default async function DoctorRewardsPage() {
  const { profile } = await requirePortal("doctor");

  const enabled = await isRewardsEnabled();
  if (!enabled) {
    redirect("/preferencias/plano");
  }

  const supabase = await createClient();
  const doctorId = await getDoctorIdFromProfile(supabase, profile.id);

  if (!doctorId) {
    // Admin sem doctor row: mostra estado vazio (acesso master)
    return (
      <div className="max-w-5xl mx-auto px-5 py-8">
        <h1 className="text-2xl font-bold text-text-primary mb-1">Apex Rewards</h1>
        <p className="text-sm text-text-muted">
          Acesso administrativo — programa de pontos é específico de doctors. Veja métricas em /admin/rewards.
        </p>
      </div>
    );
  }

  await ensureDoctorRewardsRow(doctorId);
  await processPassiveRewards(doctorId);

  const tier = await getCurrentDoctorTier(supabase);
  const [balance, referralStats, missions, banner, achievements, streak] = await Promise.all([
    getRewardsBalance(doctorId, tier),
    getReferralStats(doctorId),
    getWeeklyMissions(doctorId),
    getFeaturedBanner(),
    getDoctorAchievements(doctorId),
    getStreakInfo(doctorId),
  ]);

  // Histórico (últimas 50 earnings + redemptions). Server-side pra hidratar sem flash.
  const admin = createAdminClient();
  const [earningsRes, redemptionsRes] = await Promise.all([
    admin
      .from("doctor_rewards_earnings")
      .select("id, action, base_points, multiplier, effective_points, created_at")
      .eq("doctor_id", doctorId)
      .order("created_at", { ascending: false })
      .limit(50),
    admin
      .from("doctor_rewards_redemptions")
      .select("id, reward, cost_points, status, expires_at, created_at")
      .eq("doctor_id", doctorId)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  return (
    <RewardsDashboard
      balance={balance}
      tier={tier}
      referralStats={referralStats}
      missions={missions}
      banner={banner}
      achievements={achievements}
      doctorId={doctorId}
      streak={streak}
      earnings={(earningsRes.data ?? []) as never}
      redemptions={(redemptionsRes.data ?? []) as never}
    />
  );
}
