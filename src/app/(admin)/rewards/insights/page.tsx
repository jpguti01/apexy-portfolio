import Link from "next/link";
import {
  ArrowLeft,
  Award,
  Coins,
  Crown,
  PiggyBank,
  Target,
  TrendingDown,
  TrendingUp,
  Users,
} from "lucide-react";
import { requirePortal } from "@/lib/auth/require";
import { createAdminClient } from "@/lib/supabase/server";

export default async function AdminRewardsInsightsPage() {
  await requirePortal("admin");
  const admin = createAdminClient();

  // Janela: últimos 90 dias pra cohort/retention.
  const now = new Date();
  const day30 = new Date(now.getTime() - 30 * 86400_000).toISOString();
  const day90 = new Date(now.getTime() - 90 * 86400_000).toISOString();
  const day7 = new Date(now.getTime() - 7 * 86400_000).toISOString();
  const day14 = new Date(now.getTime() - 14 * 86400_000).toISOString();

  const [
    enrolledRes,
    activeWeekRes,
    activeMonthRes,
    earningsThisWeekRes,
    earningsLastWeekRes,
    redemptionsActiveRes,
    referralsRes,
    missionsRes,
    cohort30Res,
    cohort90Res,
    doctorsTierRes,
    paymentsThisMonthRes,
  ] = await Promise.all([
    admin.from("doctor_rewards").select("doctor_id, total_points, lifetime_points, current_level, created_at"),
    admin
      .from("doctor_rewards_earnings")
      .select("doctor_id")
      .gte("created_at", day7),
    admin
      .from("doctor_rewards_earnings")
      .select("doctor_id")
      .gte("created_at", day30),
    admin
      .from("doctor_rewards_earnings")
      .select("effective_points")
      .gte("created_at", day7),
    admin
      .from("doctor_rewards_earnings")
      .select("effective_points")
      .gte("created_at", day14)
      .lt("created_at", day7),
    admin
      .from("doctor_rewards_redemptions")
      .select("reward, cost_points, status, created_at")
      .gte("created_at", day30),
    admin.from("doctor_referrals").select("status, reward_credit_brl, created_at, converted_at"),
    admin.from("doctor_missions").select("status, completed_at, week_start, reward_points"),
    admin.from("doctor_rewards").select("doctor_id, lifetime_points, created_at").gte("created_at", day30),
    admin.from("doctor_rewards").select("doctor_id, lifetime_points, created_at").gte("created_at", day90),
    admin.from("doctors").select("id, subscription_tier"),
    admin.from("payments").select("amount, status, paid_at").eq("status", "paid").gte("paid_at", day30),
  ]);

  const enrolled = enrolledRes.data ?? [];
  const activeWeek = new Set((activeWeekRes.data ?? []).map((r) => r.doctor_id as string));
  const activeMonth = new Set((activeMonthRes.data ?? []).map((r) => r.doctor_id as string));
  const earningsThisWeek = (earningsThisWeekRes.data ?? []).reduce((s, e) => s + Number(e.effective_points), 0);
  const earningsLastWeek = (earningsLastWeekRes.data ?? []).reduce((s, e) => s + Number(e.effective_points), 0);
  const redemptions = redemptionsActiveRes.data ?? [];
  const referrals = referralsRes.data ?? [];
  const missions = missionsRes.data ?? [];
  const cohort30 = cohort30Res.data ?? [];
  const cohort90 = cohort90Res.data ?? [];
  const doctorsAll = doctorsTierRes.data ?? [];
  const paymentsMonth = paymentsThisMonthRes.data ?? [];

  // Métricas
  const enrolledCount = enrolled.length;
  const wauPct = enrolledCount > 0 ? (activeWeek.size / enrolledCount) * 100 : 0;
  const mauPct = enrolledCount > 0 ? (activeMonth.size / enrolledCount) * 100 : 0;
  const earningsWoW = earningsLastWeek > 0 ? ((earningsThisWeek - earningsLastWeek) / earningsLastWeek) * 100 : 0;

  const redemptionPts30 = redemptions.reduce((s, r) => s + Number(r.cost_points), 0);
  const redemptionCostBRL30 = redemptionPts30 * 0.05;

  // Conversão funnel: Free → Pro → Master
  const tierCounts = { free: 0, pro: 0, master: 0 };
  for (const d of doctorsAll) {
    const t = (d.subscription_tier as string) ?? "free";
    if (t === "pro") tierCounts.pro++;
    else if (t === "master") tierCounts.master++;
    else tierCounts.free++;
  }
  const totalDoctors = tierCounts.free + tierCounts.pro + tierCounts.master;
  const enrollmentRate = totalDoctors > 0 ? (enrolledCount / totalDoctors) * 100 : 0;

  // Receita do mês
  const revenueMonth = paymentsMonth.reduce((s, p) => s + Number(p.amount), 0);

  // Cohort 30 vs 90: % que ainda tá ativo
  const cohort30Active = cohort30.filter((c) => activeMonth.has(c.doctor_id as string)).length;
  const cohort90Active = cohort90.filter((c) => activeMonth.has(c.doctor_id as string)).length;
  const retention30 = cohort30.length > 0 ? (cohort30Active / cohort30.length) * 100 : 0;
  const retention90 = cohort90.length > 0 ? (cohort90Active / cohort90.length) * 100 : 0;

  // Indicações
  const refConverted = referrals.filter((r) => r.status === "converted").length;
  const refCreditPaid = referrals
    .filter((r) => r.status === "converted")
    .reduce((s, r) => s + Number(r.reward_credit_brl ?? 0), 0);

  // Mission engagement
  const missionsTotal = missions.length;
  const missionsDone = missions.filter((m) => m.status === "completed").length;
  const missionEngagement = missionsTotal > 0 ? (missionsDone / missionsTotal) * 100 : 0;

  // Burn rate avançado: pts emitidos vs pts gastos (90d)
  const totalLifetimeEmitted = enrolled.reduce((s, e) => s + Number(e.lifetime_points), 0);
  const totalCirculating = enrolled.reduce((s, e) => s + Number(e.total_points), 0);
  const totalBurned = totalLifetimeEmitted - totalCirculating;
  const burnRatePct = totalLifetimeEmitted > 0 ? (totalBurned / totalLifetimeEmitted) * 100 : 0;
  const apexCostTotalBRL = totalBurned * 0.05;
  const programROI = revenueMonth > 0 ? ((revenueMonth - apexCostTotalBRL) / revenueMonth) * 100 : 0;

  return (
    <div className="max-w-6xl mx-auto px-5 py-8 space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin/rewards" className="text-text-muted hover:text-text-primary">
          <ArrowLeft size={16} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Rewards · Insights executivos</h1>
          <p className="text-sm text-text-muted">
            Saúde financeira, retenção e conversão do programa em janelas relevantes.
          </p>
        </div>
      </div>

      {/* North Star metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Metric
          icon={Users}
          label="Enrollment rate"
          value={`${enrollmentRate.toFixed(1)}%`}
          hint={`${enrolledCount} de ${totalDoctors} doctors`}
        />
        <Metric
          icon={TrendingUp}
          label="WAU (Weekly Active)"
          value={`${wauPct.toFixed(1)}%`}
          hint={`${activeWeek.size} doctors ativos esta semana`}
        />
        <Metric
          icon={TrendingUp}
          label="MAU (Monthly Active)"
          value={`${mauPct.toFixed(1)}%`}
          hint={`${activeMonth.size} doctors ativos em 30d`}
        />
        <Metric
          icon={Target}
          label="Mission engagement"
          value={`${missionEngagement.toFixed(0)}%`}
          hint={`${missionsDone}/${missionsTotal} concluídas`}
        />
      </div>

      {/* Financeiro */}
      <Section title="Saúde financeira do programa" icon={PiggyBank}>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Metric
            icon={Coins}
            label="Pts emitidos (lifetime)"
            value={totalLifetimeEmitted.toLocaleString("pt-BR")}
            hint="ticket vitalício do programa"
          />
          <Metric
            icon={PiggyBank}
            label="Pts queimados"
            value={totalBurned.toLocaleString("pt-BR")}
            hint={`R$ ${apexCostTotalBRL.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 0 })} de custo Apex`}
          />
          <Metric
            icon={TrendingDown}
            label="Burn rate"
            value={`${burnRatePct.toFixed(1)}%`}
            hint="pts gastos / emitidos"
          />
          <Metric
            icon={TrendingUp}
            label="ROI estimado"
            value={`${programROI.toFixed(1)}%`}
            hint={`R$ ${revenueMonth.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 0 })} receita 30d`}
            tone={programROI >= 0 ? "positive" : "warning"}
          />
        </div>

        <div className="mt-4 rounded-card border border-[var(--color-border)] p-4 bg-[var(--material-card)]/30">
          <p className="text-[10px] uppercase tracking-widest text-text-muted mb-2">Custo de redemptions (30d)</p>
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-2xl font-bold text-text-primary tabular-nums" style={{ letterSpacing: "-0.02em" }}>
              R$ {redemptionCostBRL30.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
            </p>
            <p className="text-xs text-text-muted">
              {redemptionPts30.toLocaleString("pt-BR")} pts · {redemptions.length} resgates
            </p>
          </div>
          <p className="text-[11px] text-text-muted mt-2 leading-relaxed">
            <strong className="text-text-primary">Sustentabilidade:</strong> idealmente burn rate &lt;40% e custo &lt;2% MRR.
            Se acima, considere aumentar custo dos resgates ou reduzir multiplier. Se abaixo de 10%, programa pode estar
            sub-utilizado — promover na pricing page e em e-mails.
          </p>
        </div>
      </Section>

      {/* Engagement WoW */}
      <Section title="Engagement semana sobre semana" icon={TrendingUp}>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <Metric
            icon={Coins}
            label="Pts ganhos esta semana"
            value={`+${earningsThisWeek.toLocaleString("pt-BR")}`}
          />
          <Metric
            icon={Coins}
            label="Pts ganhos semana passada"
            value={`+${earningsLastWeek.toLocaleString("pt-BR")}`}
          />
          <Metric
            icon={earningsWoW >= 0 ? TrendingUp : TrendingDown}
            label="Variação WoW"
            value={`${earningsWoW > 0 ? "+" : ""}${earningsWoW.toFixed(1)}%`}
            tone={earningsWoW >= 0 ? "positive" : "warning"}
          />
        </div>
      </Section>

      {/* Retenção por cohort */}
      <Section title="Retenção por cohort" icon={Users}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <CohortCard
            label="Cohort 30 dias"
            description="Doctors que entraram nos últimos 30d"
            cohortSize={cohort30.length}
            activeNow={cohort30Active}
            retention={retention30}
          />
          <CohortCard
            label="Cohort 90 dias"
            description="Doctors que entraram nos últimos 90d"
            cohortSize={cohort90.length}
            activeNow={cohort90Active}
            retention={retention90}
          />
        </div>
      </Section>

      {/* Funnel de tier */}
      <Section title="Conversão por tier" icon={Crown}>
        <div className="grid grid-cols-3 gap-3">
          <TierFunnelCard label="Free" count={tierCounts.free} total={totalDoctors} rgb="245 158 11" />
          <TierFunnelCard label="Pro" count={tierCounts.pro} total={totalDoctors} rgb="212 245 106" />
          <TierFunnelCard label="Master" count={tierCounts.master} total={totalDoctors} rgb="168 85 247" />
        </div>
        <p className="text-[11px] text-text-muted mt-3 leading-relaxed">
          Programa Apex Rewards está disponível pra todos os tiers, mas multiplicador escala (1× / 1.5× / 2×). Movimentação
          Free → Pro deve correlacionar com adoção de rewards.
        </p>
      </Section>

      {/* Indicações */}
      <Section title="Programa de indicação" icon={Award}>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Metric icon={Users} label="Indicações totais" value={referrals.length.toLocaleString("pt-BR")} />
          <Metric icon={Crown} label="Convertidas" value={refConverted.toLocaleString("pt-BR")} />
          <Metric
            icon={TrendingUp}
            label="Taxa conversão"
            value={`${referrals.length > 0 ? ((refConverted / referrals.length) * 100).toFixed(1) : "0"}%`}
          />
          <Metric
            icon={PiggyBank}
            label="Crédito pago"
            value={`R$ ${refCreditPaid.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`}
          />
        </div>
      </Section>

      <Link
        href="/admin/rewards"
        className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-text-primary"
      >
        <ArrowLeft size={11} /> Voltar ao painel principal
      </Link>
    </div>
  );
}

function Section({ title, icon: Icon, children }: { title: string; icon: typeof Users; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <Icon size={14} className="text-brand-primary" />
        <h2 className="text-sm font-semibold text-text-primary">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: typeof Users;
  label: string;
  value: string;
  hint?: string;
  tone?: "positive" | "warning";
}) {
  const valueColor = tone === "positive" ? "rgb(212 245 106)" : tone === "warning" ? "rgb(245 158 11)" : undefined;
  return (
    <div className="bg-surface border border-[var(--color-border)] rounded-card p-4">
      <div className="flex items-center gap-1.5 mb-1">
        <Icon size={12} className="text-text-muted" />
        <p className="text-[10px] uppercase tracking-widest text-text-muted">{label}</p>
      </div>
      <p
        className="text-2xl font-bold tabular-nums leading-none"
        style={{ letterSpacing: "-0.02em", color: valueColor ?? "var(--color-text)" }}
      >
        {value}
      </p>
      {hint && <p className="text-[10px] text-text-muted/80 mt-1">{hint}</p>}
    </div>
  );
}

function CohortCard({
  label,
  description,
  cohortSize,
  activeNow,
  retention,
}: {
  label: string;
  description: string;
  cohortSize: number;
  activeNow: number;
  retention: number;
}) {
  return (
    <div className="bg-surface border border-[var(--color-border)] rounded-card p-5">
      <p className="text-sm font-semibold text-text-primary mb-0.5">{label}</p>
      <p className="text-[11px] text-text-muted mb-3">{description}</p>
      <div className="flex items-baseline justify-between gap-3 mb-2">
        <p
          className="text-3xl font-bold text-text-primary tabular-nums leading-none"
          style={{ letterSpacing: "-0.02em" }}
        >
          {retention.toFixed(1)}%
        </p>
        <p className="text-[11px] text-text-muted">
          {activeNow}/{cohortSize}
        </p>
      </div>
      <div className="h-1.5 rounded-full bg-[var(--material-active)] overflow-hidden">
        <div
          className="h-full transition-all duration-500"
          style={{
            width: `${retention}%`,
            background: retention >= 50 ? "rgb(212 245 106)" : retention >= 30 ? "rgb(234 179 8)" : "rgb(239 68 68)",
          }}
        />
      </div>
    </div>
  );
}

function TierFunnelCard({ label, count, total, rgb }: { label: string; count: number; total: number; rgb: string }) {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <div
      className="rounded-card border p-4 text-center"
      style={{
        borderColor: `rgb(${rgb} / 0.3)`,
        background: `linear-gradient(135deg, rgb(${rgb} / 0.08), transparent 70%)`,
      }}
    >
      <p className="text-sm font-semibold mb-1" style={{ color: `rgb(${rgb})` }}>
        {label}
      </p>
      <p className="text-3xl font-bold text-text-primary tabular-nums leading-none" style={{ letterSpacing: "-0.02em" }}>
        {count}
      </p>
      <p className="text-[10px] text-text-muted mt-1">{pct.toFixed(0)}% do total</p>
    </div>
  );
}
