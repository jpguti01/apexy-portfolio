"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

const KINDS = [
  { value: "consultations_3", label: "X consultas confirmadas (sugerido target 3-5)" },
  { value: "consultations_5", label: "X consultas (sugerido 5-10)" },
  { value: "consultations_10", label: "X consultas (sugerido 10-20)" },
  { value: "review_5_star", label: "X avaliações 5★" },
  { value: "review_5_star_x2", label: "X avaliações 5★ (target ≥2)" },
  { value: "content_publish", label: "X publicações no catálogo" },
  { value: "referral_registered", label: "X indicações cadastradas" },
  { value: "marketplace_lead", label: "X pacientes via marketplace" },
] as const;

const AUDIENCES = [
  { value: 'all', label: 'Todos os doctors enrolled', hint: 'Default — máximo alcance' },
  { value: 'tier_pro', label: 'Apenas Pro', hint: 'Doctors com plano Pro ativo' },
  { value: 'tier_master', label: 'Apenas Master', hint: 'Doctors com plano Master' },
  { value: 'tier_free', label: 'Apenas Free', hint: 'Drive de upgrade' },
  { value: 'top_10_lifetime', label: 'Top 10% lifetime', hint: 'Power users — recompensa loyalty' },
  { value: 'active_last_7d', label: 'Ativos nos últimos 7 dias', hint: 'Re-engagement focado' },
] as const;

interface ActiveCampaign {
  id: string;
  name: string;
  ends_at: string;
}

export function CustomMissionForm({ activeCampaigns }: { activeCampaigns: ActiveCampaign[] }) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ created: number; total: number; capped?: boolean; audience?: string } | null>(null);

  const oneWeek = new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10);

  async function onSubmit(formData: FormData) {
    setSubmitting(true);
    setError(null);
    setResult(null);
    try {
      const expiresIso = new Date(`${formData.get("expires_at")}T23:59:59-03:00`).toISOString();
      const body = {
        title: String(formData.get("title") ?? "").trim(),
        description: String(formData.get("description") ?? "").trim() || null,
        mission_kind: String(formData.get("mission_kind") ?? ""),
        target_count: Number(formData.get("target_count")),
        reward_points: Number(formData.get("reward_points")),
        expires_at: expiresIso,
        campaign_id: String(formData.get("campaign_id") ?? "") || null,
        audience: String(formData.get("audience") ?? "all"),
        doctor_limit: formData.get("doctor_limit")
          ? Number(formData.get("doctor_limit"))
          : undefined,
      };

      if (!body.title || body.title.length < 3) {
        setError("Título obrigatório (mínimo 3 caracteres).");
        setSubmitting(false);
        return;
      }

      const res = await fetch("/api/admin/rewards/missions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Falha ao criar missões");
        setSubmitting(false);
        return;
      }
      setResult({ created: json.created, total: json.total, capped: json.capped, audience: json.audience });
      setSubmitting(false);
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
      {result && (
        <div className="bg-brand-primary-soft-10 border border-brand-primary-soft-30 rounded-input px-3 py-2 text-xs text-brand-primary">
          ✓ {result.created}/{result.total} missões criadas
          {result.audience && result.audience !== "all" && ` (cohort: ${result.audience})`}
          {result.capped && " · cap 500 atingido"}
          .
        </div>
      )}

      <Field label="Título *" hint="Aparece pro doctor (ex: 'Black Friday: 20 consultas em 7 dias')">
        <input name="title" required minLength={3} maxLength={120} className="inp" placeholder="ex: Black Friday: 20 consultas em 7 dias" />
      </Field>

      <Field label="Descrição (opcional)">
        <textarea name="description" rows={2} maxLength={400} className="inp" placeholder="ex: Confirme 20 consultas durante a Black Friday e ganhe 5.000 pts bônus." />
      </Field>

      <fieldset className="space-y-3">
        <legend className="text-[10px] uppercase tracking-widest text-text-muted">Mecânica</legend>
        <Field label="Tipo de ação a contar *" hint="Calculator usa o mesmo tipo das missões semanais">
          <select name="mission_kind" required defaultValue="consultations_5" className="inp">
            {KINDS.map((k) => (
              <option key={k.value} value={k.value}>{k.label}</option>
            ))}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Target *" hint="Quantos eventos pra completar">
            <input name="target_count" type="number" required min="1" max="50" defaultValue="5" className="inp" />
          </Field>
          <Field label="Reward (pts) *" hint="Mínimo 50, máximo 10.000">
            <input name="reward_points" type="number" required min="50" max="10000" defaultValue="500" className="inp" />
          </Field>
        </div>
      </fieldset>

      <fieldset className="space-y-3 border-t border-[var(--color-hairline)] pt-4">
        <legend className="text-[10px] uppercase tracking-widest text-text-muted">Janela</legend>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Termina em *" hint="Data de expiração">
            <input name="expires_at" type="date" required defaultValue={oneWeek} className="inp" />
          </Field>
          <Field label="Cap de doctors (opcional)" hint="Default 500 (todos enrolled)">
            <input name="doctor_limit" type="number" min="1" max="500" placeholder="500" className="inp" />
          </Field>
        </div>
      </fieldset>

      <fieldset className="space-y-3 border-t border-[var(--color-hairline)] pt-4">
        <legend className="text-[10px] uppercase tracking-widest text-text-muted">Audiência</legend>
        <Field label="Quem recebe a missão *" hint="Filtra doctors antes de criar — útil pra promoções segmentadas">
          <select name="audience" required defaultValue="all" className="inp">
            {AUDIENCES.map((a) => (
              <option key={a.value} value={a.value}>
                {a.label} — {a.hint}
              </option>
            ))}
          </select>
        </Field>
      </fieldset>

      {activeCampaigns.length > 0 && (
        <fieldset className="space-y-3 border-t border-[var(--color-hairline)] pt-4">
          <legend className="text-[10px] uppercase tracking-widest text-text-muted">Pareamento (opcional)</legend>
          <Field label="Vincular a campanha ativa" hint="Útil pra missões temáticas. Não afeta lógica.">
            <select name="campaign_id" defaultValue="" className="inp">
              <option value="">— Nenhuma —</option>
              {activeCampaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} (até {new Date(c.ends_at).toLocaleDateString("pt-BR")})
                </option>
              ))}
            </select>
          </Field>
        </fieldset>
      )}

      <div className="flex items-center justify-end pt-4 border-t border-[var(--color-border)]">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-1.5 text-sm font-semibold rounded-input px-5 py-2.5 disabled:opacity-50 hover:opacity-90 transition-opacity"
          style={{
            background: "linear-gradient(135deg, rgb(168 85 247), rgb(212 175 95))",
            color: "var(--color-on-primary, #0a0a0d)",
          }}
        >
          {submitting && <Loader2 size={13} className="animate-spin" />}
          Criar missão pra todos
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
