import Link from "next/link";
import { ArrowLeft, Plus, Sparkles } from "lucide-react";
import { requirePortal } from "@/lib/auth/require";
import { createAdminClient } from "@/lib/supabase/server";
import { CampaignToggleButton } from "./_components/toggle-button";

export default async function AdminCampaignsListPage() {
  await requirePortal("admin");
  const admin = createAdminClient();

  const { data: campaigns } = await admin
    .from("doctor_rewards_campaigns")
    .select("id, name, description, banner_text, banner_rgb, starts_at, ends_at, active, multiplier_action, multiplier_value, discount_reward, discount_pct, created_at")
    .order("created_at", { ascending: false })
    .limit(50);

  const now = Date.now();

  return (
    <div className="max-w-5xl mx-auto px-5 py-8 space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin/rewards" className="text-text-muted hover:text-text-primary">
          <ArrowLeft size={16} />
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-text-primary">Campanhas Apex Rewards</h1>
          <p className="text-sm text-text-muted">
            Multiplicadores sazonais, descontos em recompensa e banners promocionais.
          </p>
        </div>
        <Link
          href="/admin/rewards/campaigns/new"
          className="inline-flex items-center gap-1.5 text-sm font-semibold rounded-input px-4 py-2 hover:opacity-90 transition-opacity"
          style={{
            background: "linear-gradient(135deg, rgb(212 175 95), rgb(168 85 247))",
            color: "var(--color-on-primary, #0a0a0d)",
          }}
        >
          <Plus size={14} /> Nova campanha
        </Link>
      </div>

      {!campaigns || campaigns.length === 0 ? (
        <div className="bg-surface border border-[var(--color-border)] rounded-card p-10 text-center">
          <Sparkles size={32} className="text-text-muted/40 mx-auto mb-3" />
          <p className="text-sm font-medium text-text-primary mb-1">Sem campanhas ainda</p>
          <p className="text-xs text-text-muted max-w-xs mx-auto leading-relaxed mb-4">
            Crie campanhas sazonais (Black Friday, aniversário Apex, dia do nutricionista) pra
            turbinar engagement e revenue.
          </p>
          <Link
            href="/admin/rewards/campaigns/new"
            className="inline-flex items-center gap-1.5 text-xs font-semibold rounded-input px-4 py-2 bg-brand-primary text-on-primary"
          >
            <Plus size={12} /> Criar primeira
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {campaigns.map((c) => {
            const startsAt = new Date(c.starts_at as string).getTime();
            const endsAt = new Date(c.ends_at as string).getTime();
            const isLive = c.active && startsAt <= now && endsAt > now;
            const isUpcoming = c.active && startsAt > now;
            const isPaused = !c.active;

            const status = isLive ? "live" : isUpcoming ? "upcoming" : isPaused ? "paused" : "past";
            const statusColor =
              status === "live" ? "212 245 106"
              : status === "upcoming" ? "234 179 8"
              : status === "paused" ? "245 158 11"
              : "100 116 139";
            const statusLabel = status === "live" ? "Ao vivo"
              : status === "upcoming" ? "Agendada"
              : status === "paused" ? "Pausada"
              : "Encerrada";

            return (
              <div
                key={c.id as string}
                className="bg-surface border rounded-card p-5"
                style={{
                  borderColor: isLive ? `rgb(${c.banner_rgb} / 0.45)` : "var(--color-border)",
                  boxShadow: isLive ? `0 0 24px -12px rgb(${c.banner_rgb} / 0.4)` : undefined,
                }}
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <Link
                    href={`/admin/rewards/campaigns/${c.id}`}
                    className="flex items-center gap-2 min-w-0 group"
                  >
                    <span
                      className="inline-flex items-center text-[10px] uppercase tracking-widest font-bold rounded-full px-2 py-0.5"
                      style={{
                        background: `rgb(${statusColor} / 0.15)`,
                        color: `rgb(${statusColor})`,
                      }}
                    >
                      {statusLabel}
                    </span>
                    <p className="text-sm font-semibold text-text-primary truncate group-hover:underline">{c.name}</p>
                  </Link>
                  <CampaignToggleButton id={c.id as string} active={c.active as boolean} />
                </div>
                {c.description && <p className="text-xs text-text-muted mb-2">{c.description}</p>}
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  {c.multiplier_value && (
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 border"
                      style={{
                        background: `rgb(${c.banner_rgb} / 0.1)`,
                        borderColor: `rgb(${c.banner_rgb} / 0.3)`,
                        color: `rgb(${c.banner_rgb})`,
                      }}
                    >
                      {c.multiplier_value}× em {c.multiplier_action === "all" ? "todas as ações" : c.multiplier_action}
                    </span>
                  )}
                  {c.discount_pct && (
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 border"
                      style={{
                        background: `rgb(${c.banner_rgb} / 0.1)`,
                        borderColor: `rgb(${c.banner_rgb} / 0.3)`,
                        color: `rgb(${c.banner_rgb})`,
                      }}
                    >
                      {c.discount_pct}% off em {c.discount_reward}
                    </span>
                  )}
                  <span className="text-text-muted ml-auto">
                    {new Date(c.starts_at as string).toLocaleDateString("pt-BR")}
                    {" → "}
                    {new Date(c.ends_at as string).toLocaleDateString("pt-BR")}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
