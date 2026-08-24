import { createClient } from "@/lib/supabase/server";
import { resolveActiveGymForProfile } from "@/lib/gym/context";
import { RetentionHero } from "@/components/gym/retention-hero";
import { RetentionChart, type RetentionChartPoint } from "@/components/gym/retention-chart";

export default async function RetencaoPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!profile) return null;

  const context = await resolveActiveGymForProfile(supabase, profile.id);
  if (!context) return null;

  const { data: snapshots } = await supabase
    .from("gym_retention_snapshots")
    .select("snapshot_date, churn_diff_pct, adoption_rate_pct, weekly_active_rate_pct, total_members")
    .eq("gym_id", context.gym.id)
    .order("snapshot_date", { ascending: false })
    .limit(30);

  const ordered = (snapshots ?? []).slice().reverse();
  const latest = ordered[ordered.length - 1];

  const chartData: RetentionChartPoint[] = ordered.map((s) => ({
    date: new Date(s.snapshot_date).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }),
    adoptionRatePct: s.adoption_rate_pct,
    weeklyActiveRatePct: s.weekly_active_rate_pct,
  }));

  return (
    <div className="p-12 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Retenção</h1>
        <p className="text-[var(--color-muted)] text-sm mt-1">
          O impacto do Apex na sua academia, em números.
        </p>
      </div>

      {latest ? (
        <>
          <RetentionHero
            churnDiffPct={latest.churn_diff_pct}
            adoptionRatePct={latest.adoption_rate_pct}
            weeklyActiveRatePct={latest.weekly_active_rate_pct}
            totalMembers={latest.total_members}
          />
          <RetentionChart data={chartData} />
        </>
      ) : (
        <div className="rounded-xl border border-dashed border-[var(--color-border)] p-12 text-center text-[var(--color-muted)]">
          Métricas serão calculadas no próximo ciclo do cron (4h UTC). Aguarde 24h após a importação dos membros.
        </div>
      )}
    </div>
  );
}
