"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trophy } from "lucide-react";

const ACTIONS = [
  { value: "all", label: "Todas as ações" },
  { value: "consultation_paid", label: "Consultas pagas" },
  { value: "marketplace_lead", label: "Pacientes do marketplace" },
  { value: "review_5_star", label: "Avaliações 5★" },
  { value: "referral_converted", label: "Indicações convertidas" },
  { value: "content_post", label: "Conteúdo publicado" },
] as const;

const MISSION_KINDS = [
  { value: "consultations_5", label: "X consultas confirmadas" },
  { value: "consultations_10", label: "X consultas (high-target)" },
  { value: "review_5_star", label: "X avaliações 5★" },
  { value: "content_publish", label: "X publicações no catálogo" },
  { value: "marketplace_lead", label: "X pacientes do marketplace" },
] as const;

const REWARDS = [
  { value: "apex_credits_50", label: "+50 mensagens Apex" },
  { value: "marketplace_boost_7d", label: "Boost marketplace 7d" },
  { value: "upgrade_master_30d", label: "Master 30 dias" },
  { value: "invoice_discount_50", label: "R$ 50 desconto" },
  { value: "badge_top_nutri", label: "Badge Top Nutri" },
  { value: "free_month", label: "1 mês grátis" },
] as const;

const PRESET_RGB = [
  { value: "212 175 95", label: "Dourado (premium)" },
  { value: "168 85 247", label: "Roxo (especial)" },
  { value: "212 245 106", label: "Verde (positivo)" },
  { value: "234 179 8", label: "Amarelo (alta-atenção)" },
  { value: "239 68 68", label: "Vermelho (urgente)" },
  { value: "212 245 106", label: "Azul (corporate)" },
];

export function CampaignForm() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [includeMission, setIncludeMission] = useState(false);

  // Default: campanha começa hoje, dura 7 dias
  const today = new Date().toISOString().slice(0, 10);
  const oneWeek = new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10);

  async function onSubmit(formData: FormData) {
    setSubmitting(true);
    setError(null);
    try {
      const body = {
        name: String(formData.get("name") ?? "").trim(),
        description: String(formData.get("description") ?? "").trim() || null,
        banner_text: String(formData.get("banner_text") ?? "").trim() || null,
        banner_rgb: String(formData.get("banner_rgb") ?? "212 175 95"),
        starts_at: new Date(`${formData.get("starts_at")}T00:00:00-03:00`).toISOString(),
        ends_at: new Date(`${formData.get("ends_at")}T23:59:59-03:00`).toISOString(),
        multiplier_action: formData.get("multiplier_action") || null,
        multiplier_value: formData.get("multiplier_value")
          ? Number(formData.get("multiplier_value"))
          : null,
        discount_reward: formData.get("discount_reward") || null,
        discount_pct: formData.get("discount_pct")
          ? Number(formData.get("discount_pct"))
          : null,
        active: formData.get("active") === "on",
      };

      // Sanity: pelo menos 1 dos 3 efeitos
      const hasMultiplier = body.multiplier_action && body.multiplier_value;
      const hasDiscount = body.discount_reward && body.discount_pct;
      const hasBanner = body.banner_text;
      if (!hasMultiplier && !hasDiscount && !hasBanner) {
        setError("Configure ao menos um efeito: multiplier, desconto ou banner.");
        setSubmitting(false);
        return;
      }
      if (!body.name) {
        setError("Nome obrigatório.");
        setSubmitting(false);
        return;
      }

      const res = await fetch("/api/admin/rewards/campaigns", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Falha ao criar campanha");
        setSubmitting(false);
        return;
      }
      const campaignId = json.id as string;

      // Step 2 (opcional): cria missão pareada
      if (includeMission) {
        const missionTitle = String(formData.get("mission_title") ?? "").trim();
        const missionKind = String(formData.get("mission_kind") ?? "");
        const missionTarget = Number(formData.get("mission_target") ?? 0);
        const missionPoints = Number(formData.get("mission_points") ?? 0);
        const missionAudience = String(formData.get("mission_audience") ?? "all");

        if (missionTitle && missionKind && missionTarget > 0 && missionPoints >= 50) {
          const mRes = await fetch("/api/admin/rewards/missions", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              title: missionTitle,
              description: body.description,
              mission_kind: missionKind,
              target_count: missionTarget,
              reward_points: missionPoints,
              expires_at: body.ends_at,
              campaign_id: campaignId,
              audience: missionAudience,
            }),
          });
          if (!mRes.ok) {
            const mJson = await mRes.json();
            setError(`Campanha criada, mas missão falhou: ${mJson.error ?? "erro"}`);
            setSubmitting(false);
            return;
          }
        }
      }

      router.push("/admin/rewards/campaigns");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro desconhecido");
      setSubmitting(false);
    }
  }

  return (
    <form
      action={onSubmit}
      className="bg-surface border border-[var(--color-border)] rounded-card p-6 space-y-5"
    >
      {error && (
        <div className="bg-danger/10 border border-danger/30 rounded-input px-3 py-2 text-xs text-danger">
          {error}
        </div>
      )}

      <Field label="Nome interno *" hint="Apenas você vê (ex: 'Black Friday 2026')">
        <input
          name="name"
          required
          maxLength={120}
          className="inp"
          placeholder="ex: Black Friday Apex Rewards"
        />
      </Field>

      <Field label="Descrição (opcional)" hint="Aparece como subtitle no banner">
        <textarea name="description" rows={2} maxLength={400} className="inp" placeholder="ex: Pontos em dobro em todas as consultas confirmadas." />
      </Field>

      <fieldset className="space-y-3">
        <legend className="text-[10px] uppercase tracking-widest text-text-muted">Janela ativa</legend>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Início *">
            <input name="starts_at" type="date" required defaultValue={today} className="inp" />
          </Field>
          <Field label="Fim *">
            <input name="ends_at" type="date" required defaultValue={oneWeek} className="inp" />
          </Field>
        </div>
      </fieldset>

      <fieldset className="space-y-3 border-t border-[var(--color-hairline)] pt-4">
        <legend className="text-[10px] uppercase tracking-widest text-text-muted">
          Efeito 1 — Multiplier boost (opcional)
        </legend>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Ação afetada">
            <select name="multiplier_action" className="inp" defaultValue="">
              <option value="">— Sem multiplier —</option>
              {ACTIONS.map((a) => (
                <option key={a.value} value={a.value}>{a.label}</option>
              ))}
            </select>
          </Field>
          <Field label="Multiplicador" hint="Ex: 2 = pontos em dobro (max 5)">
            <input name="multiplier_value" type="number" step="0.5" min="1.5" max="5" className="inp" placeholder="2" />
          </Field>
        </div>
      </fieldset>

      <fieldset className="space-y-3 border-t border-[var(--color-hairline)] pt-4">
        <legend className="text-[10px] uppercase tracking-widest text-text-muted">
          Efeito 2 — Desconto em recompensa (opcional)
        </legend>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Recompensa">
            <select name="discount_reward" className="inp" defaultValue="">
              <option value="">— Sem desconto —</option>
              {REWARDS.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </Field>
          <Field label="% off" hint="Max 75%">
            <input name="discount_pct" type="number" min="5" max="75" className="inp" placeholder="25" />
          </Field>
        </div>
      </fieldset>

      <fieldset className="space-y-3 border-t border-[var(--color-hairline)] pt-4">
        <legend className="text-[10px] uppercase tracking-widest text-text-muted">
          Efeito 3 — Banner promocional (opcional)
        </legend>
        <Field label="Texto do banner" hint="Aparece no /recompensas do doctor">
          <input name="banner_text" maxLength={120} className="inp" placeholder="ex: Black Friday: ganhe 2x em todas as consultas" />
        </Field>
        <Field label="Cor do banner">
          <select name="banner_rgb" defaultValue="212 175 95" className="inp">
            {PRESET_RGB.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </Field>
      </fieldset>

      <fieldset className="space-y-3 border-t border-[var(--color-hairline)] pt-4">
        <legend className="text-[10px] uppercase tracking-widest text-text-muted">
          Missão pareada (opcional)
        </legend>
        <label className="inline-flex items-center gap-2 text-xs text-text-primary cursor-pointer">
          <input
            type="checkbox"
            checked={includeMission}
            onChange={(e) => setIncludeMission(e.target.checked)}
            className="accent-brand-primary"
          />
          <Trophy size={12} className="text-brand-primary" />
          Criar uma missão temática junto com esta campanha
        </label>

        {includeMission && (
          <div className="space-y-3 rounded-card border border-dashed border-[var(--color-border)] p-4 bg-[var(--material-card)]/30">
            <Field label="Título da missão *" hint="Aparece pro doctor com badge 'Especial'">
              <input name="mission_title" maxLength={120} className="inp" placeholder="ex: Black Friday: 20 consultas em 7 dias" />
            </Field>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Tipo *">
                <select name="mission_kind" defaultValue="consultations_5" className="inp">
                  {MISSION_KINDS.map((k) => (
                    <option key={k.value} value={k.value}>{k.label}</option>
                  ))}
                </select>
              </Field>
              <Field label="Target *" hint="1-50">
                <input name="mission_target" type="number" min="1" max="50" defaultValue="10" className="inp" />
              </Field>
              <Field label="Reward (pts) *" hint="50-10k">
                <input name="mission_points" type="number" min="50" max="10000" defaultValue="2000" className="inp" />
              </Field>
            </div>
            <Field label="Audiência *">
              <select name="mission_audience" defaultValue="all" className="inp">
                <option value="all">Todos os doctors enrolled</option>
                <option value="tier_pro">Apenas Pro</option>
                <option value="tier_master">Apenas Master</option>
                <option value="tier_free">Apenas Free (drive de upgrade)</option>
                <option value="top_10_lifetime">Top 10% lifetime (loyalty)</option>
                <option value="active_last_7d">Ativos nos últimos 7 dias</option>
              </select>
            </Field>
            <p className="text-[10px] text-text-muted/80 leading-relaxed">
              A missão usa a janela da campanha (até {/* placeholder visual */}<strong>data de fim</strong> da campanha) e fica vinculada via campaign_id.
            </p>
          </div>
        )}
      </fieldset>

      <div className="flex items-center justify-between gap-3 pt-4 border-t border-[var(--color-border)]">
        <label className="inline-flex items-center gap-2 text-xs text-text-muted">
          <input name="active" type="checkbox" defaultChecked className="accent-brand-primary" />
          Ativar imediatamente
        </label>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-1.5 text-sm font-semibold rounded-input px-5 py-2.5 disabled:opacity-50 hover:opacity-90 transition-opacity"
          style={{
            background: "linear-gradient(135deg, rgb(212 175 95), rgb(168 85 247))",
            color: "var(--color-on-primary, #0a0a0d)",
          }}
        >
          {submitting && <Loader2 size={13} className="animate-spin" />}
          {includeMission ? "Criar campanha + missão" : "Criar campanha"}
        </button>
      </div>
    </form>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-[10px] uppercase tracking-widest text-text-muted block mb-1">{label}</span>
      {children}
      {hint && <span className="text-[10px] text-text-muted/70 block mt-1">{hint}</span>}
    </label>
  );
}
