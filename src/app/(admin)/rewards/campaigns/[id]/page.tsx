import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Coins, Gift, Sparkles, TrendingUp } from "lucide-react";
import { requirePortal } from "@/lib/auth/require";
import { createAdminClient } from "@/lib/supabase/server";
import { CampaignNotifyButton } from "../_components/notify-button";
import { CampaignToggleButton } from "../_components/toggle-button";

export default async function CampaignDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePortal("admin");
  const { id } = await params;
  const admin = createAdminClient();

  const { data: campaign } = await admin
    .from("doctor_rewards_campaigns")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!campaign) {
    return (
      <div className="max-w-4xl mx-auto px-5 py-8">
        <p className="text-sm text-text-muted">Campanha não encontrada.</p>
      </div>
    );
  }

  const startsAt = new Date(campaign.starts_at as string);
  const endsAt = new Date(campaign.ends_at as string);
  const now = Date.now();
  const isLive = (campaign.active as boolean) && startsAt.getTime() <= now && endsAt.getTime() > now;

  // Analytics: earnings com campaign_id em metadata
  const [earningsRes, redemptionsRes] = await Promise.all([
    admin
      .from("doctor_rewards_earnings")
      .select("doctor_id, base_points, effective_points, multiplier, action, created_at, metadata")
      .gte("created_at", campaign.starts_at as string)
      .lte("created_at", campaign.ends_at as string),
    admin
      .from("doctor_rewards_redemptions")
      .select("doctor_id, cost_points, reward, created_at, metadata")
      .gte("created_at", campaign.starts_at as string)
      .lte("created_at", campaign.ends_at as string),
  ]);

  // Filtra earnings que efetivamente aplicaram esta campanha (campaign_id no metadata)
  const earnings = (earningsRes.data ?? []).filter((e) => {
    const meta = e.metadata as { campaign_id?: string } | null;
    return meta?.campaign_id === id;
  });
  const redemptions = (redemptionsRes.data ?? []).filter((r) => {
    const meta = r.metadata as { campaign_id?: string } | null;
    return meta?.campaign_id === id;
  });

  // Métricas
  const uniqueDoctorsEarn = new Set(earnings.map((e) => e.doctor_id as string)).size;
  const uniqueDoctorsRedeem = new Set(redemptions.map((r) => r.doctor_id as string)).size;

  const totalPtsEmitted = earnings.reduce((s, e) => s + Number(e.effective_points), 0);
  // Pts que teriam sido emitidos SEM a campaign (base × tier × level, sem campaign multi)
  // multiplier no metadata inclui tudo. Recuperar campaign_multiplier:
  const pivotPtsWithoutCampaign = earnings.reduce((s, e) => {
    const meta = e.metadata as { campaign_multiplier?: number } | null;
    const cm = meta?.campaign_multiplier ?? 1;
    return s + (cm > 0 ? Number(e.effective_points) / cm : Number(e.effective_points));
  }, 0);
  const ptsExtraPorCampaign = totalPtsEmitted - pivotPtsWithoutCampaign;

  const totalPtsRedemed = redemptions.reduce((s, r) => s + Number(r.cost_points), 0);
  const ptsSavedByDoctors = redemptions.reduce((s, r) => {
    const meta = r.metadata as { discount_pct?: number; original_cost?: number } | null;
    if (meta?.discount_pct && meta.original_cost) {
      return s + (Number(meta.original_cost) - Number(r.cost_points));
    }
    return s;
  }, 0);

  // Custo Apex em BRL
  const apexCostBRL = (ptsExtraPorCampaign + ptsSavedByDoctors) * 0.05;

  return (
    <div className="max-w-5xl mx-auto px-5 py-8 space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin/rewards/campaigns" className="text-text-muted hover:text-text-primary">
          <ArrowLeft size={16} />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span
              className="text-[10px] uppercase tracking-widest font-bold rounded-full px-2 py-0.5"
              style={{
                background: isLive ? "rgb(212 245 106 / 0.15)" : "rgb(100 116 139 / 0.15)",
                color: isLive ? "rgb(212 245 106)" : "rgb(100 116 139)",
              }}
            >
              {isLive ? "Ao vivo" : (campaign.active as boolean) ? "Agendada/Encerrada" : "Pausada"}
            </span>
            <h1 className="text-2xl font-bold text-text-primary truncate">{campaign.name as string}</h1>
          </div>
          <p className="text-sm text-text-muted">
            {startsAt.toLocaleDateString("pt-BR")} → {endsAt.toLocaleDateString("pt-BR")}
            {campaign.description && <> · {campaign.description as string}</>}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <CampaignNotifyButton campaignId={id} alreadyNotified={false} />
          <CampaignToggleButton id={id} active={campaign.active as boolean} />
        </div>
      </div>

      {/* Configuração */}
      <div className="bg-surface border border-[var(--color-border)] rounded-card p-5">
        <p className="text-[10px] uppercase tracking-widest text-text-muted mb-3">Configuração</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <ConfigItem
            icon={TrendingUp}
            label="Multiplier"
            value={
              campaign.multiplier_value
                ? `${campaign.multiplier_value}× em ${campaign.multiplier_action === "all" ? "todas as ações" : (campaign.multiplier_action as string)}`
                : "—"
            }
          />
          <ConfigItem
            icon={Gift}
            label="Desconto em recompensa"
            value={
              campaign.discount_pct
                ? `${campaign.discount_pct}% off em ${campaign.discount_reward as string}`
                : "—"
            }
          />
          <ConfigItem
            icon={Sparkles}
            label="Banner"
            value={(campaign.banner_text as string | null) ?? "—"}
          />
        </div>
      </div>

      {/* Analytics — Multiplier */}
      <div className="bg-surface border border-[var(--color-border)] rounded-card p-5">
        <div className="flex items-center gap-2 mb-3">
          <Coins size={14} className="text-brand-primary" />
          <p className="text-sm font-semibold text-text-primary">Impacto: pontos emitidos</p>
        </div>
        {!campaign.multiplier_value ? (
          <p className="text-xs text-text-muted">Sem multiplier configurado.</p>
        ) : earnings.length === 0 ? (
          <p className="text-xs text-text-muted">Nenhum doctor pontuou via campaign ainda.</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Metric label="Doctors afetados" value={uniqueDoctorsEarn.toLocaleString("pt-BR")} hint="únicos" />
            <Metric label="Eventos pontuados" value={earnings.length.toLocaleString("pt-BR")} />
            <Metric
              label="Pts emitidos"
              value={`+${totalPtsEmitted.toLocaleString("pt-BR")}`}
              hint={`com campaign ativa`}
            />
            <Metric
              label="Pts extras pela campaign"
              value={`+${Math.round(ptsExtraPorCampaign).toLocaleString("pt-BR")}`}
              hint={`vs sem boost`}
              tone="positive"
            />
          </div>
        )}
      </div>

      {/* Analytics — Discount */}
      <div className="bg-surface border border-[var(--color-border)] rounded-card p-5">
        <div className="flex items-center gap-2 mb-3">
          <Gift size={14} className="text-brand-primary" />
          <p className="text-sm font-semibold text-text-primary">Impacto: resgates com desconto</p>
        </div>
        {!campaign.discount_pct ? (
          <p className="text-xs text-text-muted">Sem desconto em recompensa configurado.</p>
        ) : redemptions.length === 0 ? (
          <p className="text-xs text-text-muted">Nenhum resgate via campaign ainda.</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Metric label="Doctors resgataram" value={uniqueDoctorsRedeem.toLocaleString("pt-BR")} hint="únicos" />
            <Metric label="Resgates" value={redemptions.length.toLocaleString("pt-BR")} />
            <Metric
              label="Pts gastos (com desconto)"
              value={`-${totalPtsRedemed.toLocaleString("pt-BR")}`}
            />
            <Metric
              label="Pts economizados pelos doctors"
              value={`${Math.round(ptsSavedByDoctors).toLocaleString("pt-BR")}`}
              tone="positive"
            />
          </div>
        )}
      </div>

      {/* Custo total Apex */}
      <div
        className="rounded-card border p-5"
        style={{
          borderColor: "rgb(212 175 95 / 0.35)",
          background: "linear-gradient(135deg, rgb(212 175 95 / 0.06), transparent 60%), var(--color-surface)",
        }}
      >
        <div className="flex items-center gap-2 mb-3">
          <ArrowUpRight size={14} style={{ color: "rgb(212 175 95)" }} />
          <p className="text-sm font-semibold text-text-primary">Custo total Apex desta campanha</p>
        </div>
        <p className="text-3xl font-bold text-text-primary tabular-nums leading-none mb-2" style={{ letterSpacing: "-0.02em" }}>
          R$ {apexCostBRL.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
        </p>
        <p className="text-xs text-text-muted leading-relaxed">
          Soma de pts extras emitidos pela campaign (multiplier) + pts economizados pelos doctors em resgates (desconto), convertido em BRL via 1 pt = R$ 0,05.
          Avalie ROI cruzando com receita gerada no período (consultas confirmadas, novas assinaturas).
        </p>
      </div>

      {/* Ações destrutivas */}
      <div className="bg-surface border border-[var(--color-border)] rounded-card p-5">
        <p className="text-[10px] uppercase tracking-widest text-text-muted mb-3">Ações</p>
        <div className="flex items-center gap-2 flex-wrap">
          <Link
            href="/admin/rewards/campaigns"
            className="text-xs text-text-muted hover:text-text-primary"
          >
            ← Voltar à lista
          </Link>
        </div>
      </div>
    </div>
  );
}

function ConfigItem({ icon: Icon, label, value }: { icon: typeof TrendingUp; label: string; value: string }) {
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-1">
        <Icon size={12} className="text-text-muted" />
        <p className="text-[10px] uppercase tracking-widest text-text-muted">{label}</p>
      </div>
      <p className="text-sm text-text-primary">{value}</p>
    </div>
  );
}

function Metric({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: "positive" }) {
  const valueColor = tone === "positive" ? "rgb(212 245 106)" : undefined;
  return (
    <div>
      <p className="text-[10px] uppercase tracking-widest text-text-muted mb-1">{label}</p>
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
