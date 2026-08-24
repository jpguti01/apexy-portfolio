"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Plus, Trash2, RotateCw, Power } from "lucide-react";
import { cn } from "@/lib/utils";

type UpdateRow = {
  id: string;
  title: string;
  body: string;
  badge: string | null;
  cta_label: string | null;
  cta_href: string | null;
  audience: string;
  active: boolean;
  published_at: string;
  created_at: string;
  updated_at: string;
};

const AUDIENCES: { value: "patient" | "doctor" | "all"; label: string }[] = [
  { value: "patient", label: "Pacientes" },
  { value: "doctor", label: "Especialistas" },
  { value: "all", label: "Todos" },
];

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

interface Props {
  initial: UpdateRow[];
}

export function UpdatesManager({ initial }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Form state (criação)
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [badge, setBadge] = useState("Novo");
  const [ctaLabel, setCtaLabel] = useState("Ver agora");
  const [ctaHref, setCtaHref] = useState("");
  const [audience, setAudience] = useState<"patient" | "doctor" | "all">("patient");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function resetForm() {
    setTitle("");
    setBody("");
    setBadge("Novo");
    setCtaLabel("Ver agora");
    setCtaHref("");
    setAudience("patient");
    setSubmitError(null);
  }

  async function createUpdate() {
    if (submitting) return;
    setSubmitError(null);
    if (!title.trim() || !body.trim()) {
      setSubmitError("Título e descrição são obrigatórios.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/updates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          body: body.trim(),
          badge: badge.trim() || undefined,
          cta_label: ctaLabel.trim() || undefined,
          cta_href: ctaHref.trim() || undefined,
          audience,
          active: true,
        }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json?.error ?? "erro");
      }
      resetForm();
      setCreating(false);
      startTransition(() => router.refresh());
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : "Falha ao criar.");
    } finally {
      setSubmitting(false);
    }
  }

  async function patchUpdate(id: string, patch: Record<string, unknown>) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/updates/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error("falha");
      startTransition(() => router.refresh());
    } catch (e) {
      console.error(e);
      alert("Não foi possível atualizar.");
    } finally {
      setBusyId(null);
    }
  }

  async function deleteUpdate(id: string) {
    if (!confirm("Apagar essa novidade? Ação irreversível.")) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/updates/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("falha");
      startTransition(() => router.refresh());
    } catch (e) {
      console.error(e);
      alert("Não foi possível apagar.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <div className="mb-6 flex justify-end">
        {!creating && (
          <button
            onClick={() => setCreating(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-cardLg bg-brand-primary text-on-primary text-sm font-semibold"
          >
            <Plus size={16} /> Nova novidade
          </button>
        )}
      </div>

      {creating && (
        <div className="mb-6 p-5 rounded-cardLg bg-surface border border-[var(--color-border)] space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-brand-primary" />
            <h2 className="text-sm font-semibold text-text-primary">Nova novidade</h2>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="label-eyebrow mb-1 block">Título</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value.slice(0, 120))}
                placeholder="ex: Nova foto de refeição com IA"
                className="w-full p-3 rounded-input bg-app-bg border border-border-subtle focus:border-brand-primary text-sm text-text-primary placeholder:text-text-muted outline-none"
              />
            </div>
            <div>
              <label className="label-eyebrow mb-1 block">Badge (opcional)</label>
              <input
                value={badge}
                onChange={(e) => setBadge(e.target.value.slice(0, 24))}
                placeholder="Novo, Beta, Melhoria…"
                className="w-full p-3 rounded-input bg-app-bg border border-border-subtle focus:border-brand-primary text-sm text-text-primary placeholder:text-text-muted outline-none"
              />
            </div>
          </div>

          <div>
            <label className="label-eyebrow mb-1 block">Descrição</label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value.slice(0, 2000))}
              rows={4}
              placeholder="Conta em 2-3 linhas o que mudou e por que o usuário deveria se importar."
              className="w-full p-3 rounded-card bg-app-bg border border-border-subtle focus:border-brand-primary text-sm text-text-primary placeholder:text-text-muted outline-none resize-none"
            />
            <p className="text-[11px] text-text-muted mt-1 text-right">{body.length}/2000</p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="label-eyebrow mb-1 block">Texto do botão (opcional)</label>
              <input
                value={ctaLabel}
                onChange={(e) => setCtaLabel(e.target.value.slice(0, 40))}
                placeholder="Ver agora, Experimentar…"
                className="w-full p-3 rounded-input bg-app-bg border border-border-subtle focus:border-brand-primary text-sm text-text-primary placeholder:text-text-muted outline-none"
              />
            </div>
            <div>
              <label className="label-eyebrow mb-1 block">
                Link de destino (opcional)
              </label>
              <input
                value={ctaHref}
                onChange={(e) => setCtaHref(e.target.value.slice(0, 200))}
                placeholder="/treino, /catalogo, https://…"
                className="w-full p-3 rounded-input bg-app-bg border border-border-subtle focus:border-brand-primary text-sm text-text-primary placeholder:text-text-muted outline-none"
              />
            </div>
          </div>

          <div>
            <label className="label-eyebrow mb-2 block">Para quem</label>
            <div className="flex flex-wrap gap-2">
              {AUDIENCES.map((a) => {
                const active = audience === a.value;
                return (
                  <button
                    key={a.value}
                    type="button"
                    onClick={() => setAudience(a.value)}
                    className={cn(
                      "px-3.5 py-1.5 rounded-full border text-sm font-medium transition-all",
                      active
                        ? "bg-brand-primary/10 border-brand-primary text-text-primary"
                        : "bg-app-bg border-[var(--color-border)] text-text-muted hover:border-white/20 hover:text-text-primary"
                    )}
                  >
                    {a.label}
                  </button>
                );
              })}
            </div>
          </div>

          {submitError && (
            <p className="text-sm text-danger" role="alert">
              {submitError}
            </p>
          )}

          <div className="flex items-center gap-2 justify-end pt-2">
            <button
              onClick={() => {
                setCreating(false);
                resetForm();
              }}
              disabled={submitting}
              className="px-4 py-2.5 rounded-cardLg border border-border-subtle text-sm text-text-muted hover:text-text-primary hover:border-white/15 transition-colors disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              onClick={createUpdate}
              disabled={submitting}
              className="px-5 py-2.5 rounded-cardLg bg-brand-primary text-on-primary text-sm font-semibold disabled:opacity-60"
            >
              {submitting ? "Publicando…" : "Publicar"}
            </button>
          </div>
        </div>
      )}

      {initial.length === 0 ? (
        <div className="p-8 rounded-cardLg bg-surface border border-[var(--color-border)] text-center text-sm text-text-muted">
          Nenhuma novidade publicada ainda.
        </div>
      ) : (
        <ul className="space-y-3">
          {initial.map((u) => {
            const busy = busyId === u.id || isPending;
            return (
              <li
                key={u.id}
                className={cn(
                  "p-5 rounded-cardLg border",
                  u.active
                    ? "bg-surface border-[var(--color-border)]"
                    : "bg-surface/50 border-[var(--color-hairline)] opacity-60"
                )}
              >
                <div className="flex items-start justify-between gap-4 mb-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    {u.badge && (
                      <span className="text-[11px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full bg-brand-primary/15 text-brand-primary">
                        {u.badge}
                      </span>
                    )}
                    <span className="text-[11px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full bg-[var(--material-active)] text-text-muted">
                      {u.audience}
                    </span>
                    {!u.active && (
                      <span className="text-[11px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full bg-danger/15 text-danger">
                        inativo
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => patchUpdate(u.id, { republish: true })}
                      disabled={busy}
                      title="Republicar (aparece de novo pra quem já tinha visto)"
                      className="p-2 rounded-input text-text-muted hover:text-text-primary hover:bg-[var(--material-active)] transition-colors disabled:opacity-50"
                    >
                      <RotateCw size={15} />
                    </button>
                    <button
                      onClick={() => patchUpdate(u.id, { active: !u.active })}
                      disabled={busy}
                      title={u.active ? "Desativar" : "Ativar"}
                      className="p-2 rounded-input text-text-muted hover:text-text-primary hover:bg-[var(--material-active)] transition-colors disabled:opacity-50"
                    >
                      <Power size={15} />
                    </button>
                    <button
                      onClick={() => deleteUpdate(u.id)}
                      disabled={busy}
                      title="Apagar"
                      className="p-2 rounded-input text-text-muted hover:text-danger hover:bg-danger/10 transition-colors disabled:opacity-50"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
                <h3 className="font-syne text-base font-bold text-text-primary mb-1">
                  {u.title}
                </h3>
                <p className="text-sm text-text-muted whitespace-pre-wrap leading-relaxed">
                  {u.body}
                </p>
                <div className="mt-3 pt-3 border-t border-[var(--color-hairline)] flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-text-muted">
                  <span>Publicado em {formatDate(u.published_at)}</span>
                  {u.cta_href && (
                    <span>
                      CTA: <span className="text-text-primary">{u.cta_label ?? "Ver agora"}</span>{" "}
                      → <span className="font-mono">{u.cta_href}</span>
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
