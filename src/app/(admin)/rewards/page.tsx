import { requirePortal } from "@/lib/auth/require";
import { createAdminClient } from "@/lib/supabase/server";
import { Award, Coins, Crown, Gem, Medal, Sparkles, TrendingUp, Trophy, UserPlus, Users, Zap, type LucideIcon } from "lucide-react";
import { ApexyIconBadge, apexyIconToneFromRgb } from "@/components/brand/apexy-icon-badge";
import Link from "next/link";

export default async function AdminRewardsPage() {
  await requirePortal("admin");

  const admin = createAdminClient();

  // Stats globais. Faz tudo em paralelo pra resposta rápida.
  const [
    flagRes,
    rewardsRes,
    earningsAggRes,
    redemptionsAggRes,
    referralsAggRes,
    topEarnersRes,
  ] = await Promise.all([
    admin.from("feature_flags").select("enabled_globally").eq("key", "doctor_rewards_enabled").maybeSingle(),
    admin.from("doctor_rewards").select("doctor_id, total_points, lifetime_points, current_level"),
    admin.from("doctor_rewards_earnings").select("action, effective_points, created_at"),
    admin.from("doctor_rewards_redemptions").select("reward, cost_points, status, created_at"),
    admin.from("doctor_referrals").select("status, reward_credit_brl"),
    admin
      .from("doctor_rewards")
      .select("doctor_id, total_points, lifetime_points, current_level, referral_code")
      .order("lifetime_points", { ascending: false })
      .limit(10),
  ]);

  const flagEnabled = flagRes.data?.enabled_globally === true;
  const rewards = rewardsRes.data ?? [];
  const earnings = earningsAggRes.data ?? [];
  const redemptions = redemptionsAggRes.data ?? [];
  const referrals = referralsAggRes.data ?? [];
  const topEarners = topEarnersRes.data ?? [];

  // Aggregates
  const enrolled = rewards.length;
  const totalLifetime = rewards.reduce((s, r) => s + Number(r.lifetime_points ?? 0), 0);
  const totalCirculating = rewards.reduce((s, r) => s + Number(r.total_points ?? 0), 0);
  const levelDist: Record<string, number> = { bronze: 0, prata: 0, ouro: 0, platina: 0 };
  for (const r of rewards) levelDist[r.current_level as string] = (levelDist[r.current_level as string] ?? 0) + 1;

  const earningsTotalPts = earnings.reduce((s, e) => s + Number(e.effective_points ?? 0), 0);
  const earningsByAction: Record<string, { count: number; pts: number }> = {};
  for (const e of earnings) {
    const action = e.action as string;
    earningsByAction[action] ??= { count: 0, pts: 0 };
    earningsByAction[action].count++;
    earningsByAction[action].pts += Number(e.effective_points ?? 0);
  }

  const redemptionsTotalPts = redemptions.reduce((s, r) => s + Number(r.cost_points ?? 0), 0);
  const redemptionsByReward: Record<string, number> = {};
  for (const r of redemptions) {
    const reward = r.reward as string;
    redemptionsByReward[reward] = (redemptionsByReward[reward] ?? 0) + 1;
  }

  // Burn rate = pts gastos / pts ganhos
  const burnRate = earningsTotalPts > 0 ? (redemptionsTotalPts / earningsTotalPts) * 100 : 0;

  // Custo Apex em BRL: 1 pt = R$ 0,05 (POINTS_TO_BRL)
  const apexCostBRL = redemptionsTotalPts * 0.05;

  // Referrals
  const referralsTotal = referrals.length;
  const referralsConverted = referrals.filter((r) => r.status === "converted").length;
  const referralsConversionRate = referralsTotal > 0 ? (referralsConverted / referralsTotal) * 100 : 0;
  const totalReferralPayoutBRL = referrals.reduce((s, r) => s + Number(r.reward_credit_brl ?? 0), 0);

  return (
    <div className="max-w-6xl mx-auto px-5 py-8 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Coins size={18} className="text-brand-primary" />
            <h1 className="text-2xl font-bold text-text-primary">Apex Rewards · Admin</h1>
          </div>
          <p className="text-sm text-text-muted">
            Saúde financeira do programa — saldo circulante, burn rate, distribuição de níveis e top earners.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/rewards/campaigns"
            className="inline-flex items-center gap-1 text-xs font-semibold rounded-input px-3 py-1.5 border border-[var(--color-border)] hover:border-[var(--color-border-mid)] text-text-primary transition-colors"
          >
            Campanhas →
          </Link>
          <Link
            href="/admin/rewards/missions"
            className="inline-flex items-center gap-1 text-xs font-semibold rounded-input px-3 py-1.5 border border-[var(--color-border)] hover:border-[var(--color-border-mid)] text-text-primary transition-colors"
          >
            Missões →
          </Link>
          <Link
            href="/admin/rewards/insights"
            className="inline-flex items-center gap-1 text-xs font-semibold rounded-input px-3 py-1.5 border border-[var(--color-border)] hover:border-[var(--color-border-mid)] text-text-primary transition-colors"
          >
            Insights →
          </Link>
          <span
            className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-widest font-bold rounded-full px-2.5 py-1.5 border"
            style={{
              background: flagEnabled ? "rgb(212 245 106 / 0.12)" : "rgb(245 158 11 / 0.12)",
              borderColor: flagEnabled ? "rgb(212 245 106 / 0.4)" : "rgb(245 158 11 / 0.4)",
              color: flagEnabled ? "rgb(212 245 106)" : "rgb(245 158 11)",
            }}
          >
            {flagEnabled ? "Ativo" : "Desligado"}
          </span>
        </div>
      </div>

      {/* KPIs principais */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KPI icon={Users} label="Doctors no programa" value={enrolled.toLocaleString("pt-BR")} />
        <KPI icon={Coins} label="Pontos circulando" value={totalCirculating.toLocaleString("pt-BR")} />
        <KPI icon={TrendingUp} label="Lifetime emitidos" value={totalLifetime.toLocaleString("pt-BR")} />
        <KPI
          icon={Award}
          label="Burn rate"
          value={`${burnRate.toFixed(1)}%`}
          hint={`R$ ${apexCostBRL.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 0 })} de custo Apex`}
        />
      </div>

      {/* Distribuição de níveis */}
      <div className="bg-surface border border-[var(--color-border)] rounded-card p-5">
        <div className="flex items-center gap-2 mb-3">
          <Trophy size={14} className="text-brand-primary" />
          <p className="text-sm font-semibold text-text-primary">Distribuição de níveis</p>
        </div>
        <div className="grid grid-cols-4 gap-3">
          <LevelCard icon={Award} name="Bronze" rgb="180 130 80" count={levelDist.bronze ?? 0} total={enrolled} />
          <LevelCard icon={Medal} name="Prata" rgb="180 180 195" count={levelDist.prata ?? 0} total={enrolled} />
          <LevelCard icon={Trophy} name="Ouro" rgb="234 179 8" count={levelDist.ouro ?? 0} total={enrolled} />
          <LevelCard icon={Gem} name="Platina" rgb="212 245 106" count={levelDist.platina ?? 0} total={enrolled} />
        </div>
      </div>

      {/* Earnings por ação */}
      <div className="bg-surface border border-[var(--color-border)] rounded-card p-5">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles size={14} className="text-brand-primary" />
          <p className="text-sm font-semibold text-text-primary">Pontos emitidos por ação</p>
        </div>
        {Object.keys(earningsByAction).length === 0 ? (
          <p className="text-xs text-text-muted">Sem earnings registrados ainda.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[10px] uppercase tracking-widest text-text-muted border-b border-[var(--color-border)]">
                <th className="text-left py-2 font-medium">Ação</th>
                <th className="text-right py-2 font-medium">Eventos</th>
                <th className="text-right py-2 font-medium">Pontos emitidos</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(earningsByAction)
                .sort(([, a], [, b]) => b.pts - a.pts)
                .map(([action, data]) => (
                  <tr key={action} className="border-b border-[var(--color-hairline)]">
                    <td className="py-2 text-text-primary">{actionLabel(action)}</td>
                    <td className="py-2 text-right text-text-muted tabular-nums">{data.count.toLocaleString("pt-BR")}</td>
                    <td className="py-2 text-right text-text-primary font-semibold tabular-nums">+{data.pts.toLocaleString("pt-BR")}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Redemptions */}
      <div className="bg-surface border border-[var(--color-border)] rounded-card p-5">
        <div className="flex items-center gap-2 mb-3">
          <Zap size={14} className="text-brand-primary" />
          <p className="text-sm font-semibold text-text-primary">Recompensas resgatadas</p>
        </div>
        {Object.keys(redemptionsByReward).length === 0 ? (
          <p className="text-xs text-text-muted">Sem resgates ainda.</p>
        ) : (
          <ul className="space-y-2">
            {Object.entries(redemptionsByReward)
              .sort(([, a], [, b]) => b - a)
              .map(([reward, count]) => (
                <li key={reward} className="flex items-center justify-between text-sm">
                  <span className="text-text-primary">{rewardLabel(reward)}</span>
                  <span className="text-text-muted tabular-nums">{count} resgate{count !== 1 ? "s" : ""}</span>
                </li>
              ))}
          </ul>
        )}
      </div>

      {/* Indicações */}
      <div className="bg-surface border border-[var(--color-border)] rounded-card p-5">
        <div className="flex items-center gap-2 mb-3">
          <UserPlus size={14} className="text-brand-primary" />
          <p className="text-sm font-semibold text-text-primary">Programa de indicação</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <KPI icon={UserPlus} label="Indicações" value={referralsTotal.toLocaleString("pt-BR")} compact />
          <KPI icon={Crown} label="Convertidas" value={referralsConverted.toLocaleString("pt-BR")} compact />
          <KPI icon={TrendingUp} label="Taxa conversão" value={`${referralsConversionRate.toFixed(1)}%`} compact />
          <KPI
            icon={Coins}
            label="Total pago"
            value={`R$ ${totalReferralPayoutBRL.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`}
            compact
          />
        </div>
      </div>

      {/* Top earners */}
      <div className="bg-surface border border-[var(--color-border)] rounded-card p-5">
        <div className="flex items-center gap-2 mb-3">
          <Trophy size={14} className="text-brand-primary" />
          <p className="text-sm font-semibold text-text-primary">Top 10 doctors (lifetime)</p>
        </div>
        {topEarners.length === 0 ? (
          <p className="text-xs text-text-muted">Ninguém pontuou ainda.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[10px] uppercase tracking-widest text-text-muted border-b border-[var(--color-border)]">
                <th className="text-left py-2 font-medium">#</th>
                <th className="text-left py-2 font-medium">Doctor ID</th>
                <th className="text-left py-2 font-medium">Código</th>
                <th className="text-left py-2 font-medium">Nível</th>
                <th className="text-right py-2 font-medium">Saldo</th>
                <th className="text-right py-2 font-medium">Lifetime</th>
              </tr>
            </thead>
            <tbody>
              {topEarners.map((d, i) => (
                <tr key={d.doctor_id} className="border-b border-[var(--color-hairline)]">
                  <td className="py-2 text-text-muted tabular-nums">{i + 1}</td>
                  <td className="py-2 text-text-primary text-[11px] font-mono">{(d.doctor_id as string).slice(0, 8)}…</td>
                  <td className="py-2 text-text-muted text-[11px] font-mono">{d.referral_code}</td>
                  <td className="py-2 text-text-primary capitalize">{d.current_level as string}</td>
                  <td className="py-2 text-right text-text-primary tabular-nums">{Number(d.total_points).toLocaleString("pt-BR")}</td>
                  <td className="py-2 text-right text-text-primary font-semibold tabular-nums">{Number(d.lifetime_points).toLocaleString("pt-BR")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Link
        href="/admin"
        className="inline-flex text-xs text-text-muted hover:text-text-primary"
      >
        ← Voltar pro admin
      </Link>
    </div>
  );
}

function KPI({ icon: Icon, label, value, hint, compact }: { icon: typeof Users; label: string; value: string; hint?: string; compact?: boolean }) {
  return (
    <div className="bg-surface border border-[var(--color-border)] rounded-card p-4">
      <div className="flex items-center gap-1.5 mb-1">
        <Icon size={12} className="text-text-muted" />
        <p className="text-[10px] uppercase tracking-widest text-text-muted">{label}</p>
      </div>
      <p
        className={`font-bold text-text-primary tabular-nums leading-none ${compact ? "text-xl" : "text-2xl"}`}
        style={{ letterSpacing: "-0.02em" }}
      >
        {value}
      </p>
      {hint && <p className="text-[10px] text-text-muted/80 mt-1">{hint}</p>}
    </div>
  );
}

function LevelCard({ icon: Icon, name, rgb, count, total }: { icon: LucideIcon; name: string; rgb: string; count: number; total: number }) {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <div
      className="rounded-card p-4 border text-center"
      style={{ borderColor: `rgb(${rgb} / 0.3)`, background: `linear-gradient(135deg, rgb(${rgb} / 0.08), transparent 70%)` }}
    >
      <ApexyIconBadge
        icon={Icon}
        rgb={rgb}
        tone={apexyIconToneFromRgb(rgb)}
        size="md"
        active
        className="mx-auto mb-2"
      />
      <p className="text-sm font-semibold" style={{ color: `rgb(${rgb})` }}>
        {name}
      </p>
      <p className="text-xl font-bold text-text-primary tabular-nums leading-none mt-1">{count}</p>
      <p className="text-[10px] text-text-muted/70 mt-1">{pct.toFixed(0)}%</p>
    </div>
  );
}

function actionLabel(action: string): string {
  const map: Record<string, string> = {
    consultation_paid: "Consulta paga",
    marketplace_lead: "Paciente novo (marketplace)",
    review_5_star: "Avaliação 5★",
    referral_converted: "Indicação convertida",
    content_post: "Conteúdo publicado",
    streak_30d: "Streak 30 dias",
    monthly_loyalty: "Loyalty mensal",
    onboarding_complete: "Onboarding completo",
    admin_grant: "Bônus admin",
  };
  return map[action] ?? action;
}

function rewardLabel(reward: string): string {
  const map: Record<string, string> = {
    apex_credits_50: "+50 mensagens Apex",
    marketplace_boost_7d: "Boost marketplace 7d",
    upgrade_master_30d: "Upgrade Master 30d",
    invoice_discount_50: "R$ 50 desconto fatura",
    badge_top_nutri: "Badge Top Nutri",
    free_month: "1 mês grátis",
  };
  return map[reward] ?? reward;
}
