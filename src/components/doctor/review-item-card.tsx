"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, Pencil, Trash2, X, Sparkles } from "lucide-react";
import {
  approveItem,
  correctItem,
  deleteItem,
  applyAiSuggestion,
  rejectAiSuggestion,
} from "@/app/(doctor)/alimentos/revisao/actions";
import { formatPortionRef } from "@/lib/food-library/format-portion";

interface AuditFlag {
  code: string;
  [k: string]: unknown;
}

interface ItemRow {
  id: string;
  name: string;
  brand: string | null;
  category: string | null;
  image_url: string | null;
  ref_qty: number;
  ref_weight_g: number;
  unit: string;
  protein_g: number;
  fat_g: number;
  carbs_g: number;
  fiber_g: number | null;
  sodium_mg: number | null;
  calories: number;
  audit_notes: unknown;
}

interface FlagLabel { label: string; severity: "warn" | "error" }

interface VerificationLink {
  label: string;
  url: string;
  kind: "tbca" | "ibge" | "anvisa" | "off" | "usda";
  description: string;
}

interface AiSuggestion {
  id: string;
  food_id: string;
  reviewer_model: string;
  name_ok: boolean;
  suggested_name: string | null;
  macros_assessment: string;
  suggested_macros: {
    kcal: number; protein_g: number; fat_g: number; carbs_g: number;
    fiber_g: number | null; sodium_mg: number | null;
  } | null;
  confidence: number;
  reasoning: string | null;
  sources: unknown;
  verification_links: VerificationLink[] | null;
  created_at: string;
}

interface Props {
  item: ItemRow;
  flagLabels: Record<string, FlagLabel>;
  aiSuggestion?: AiSuggestion | null;
}

export function ReviewItemCard({ item, flagLabels, aiSuggestion }: Props) {
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [hidden, setHidden] = useState(false);

  // Edit form state
  const [protein, setProtein] = useState(Number(item.protein_g));
  const [fat, setFat] = useState(Number(item.fat_g));
  const [carbs, setCarbs] = useState(Number(item.carbs_g));
  const [fiber, setFiber] = useState(item.fiber_g === null ? "" : String(item.fiber_g));
  const [sodium, setSodium] = useState(item.sodium_mg === null ? "" : String(item.sodium_mg));
  const [calories, setCalories] = useState(Number(item.calories));

  // audit_notes shape: { audited_at, flags: [{ code, ... }] }
  const auditObj = (item.audit_notes ?? {}) as { flags?: AuditFlag[]; audited_at?: string };
  const flags = Array.isArray(auditObj.flags) ? auditObj.flags : [];

  if (hidden) return null;

  function handleApprove() {
    setError(null);
    startTransition(async () => {
      const r = await approveItem(item.id);
      if (r.ok) setHidden(true);
      else setError(r.error ?? "Falha ao aprovar");
    });
  }

  function handleCorrect() {
    setError(null);
    startTransition(async () => {
      const r = await correctItem({
        id: item.id,
        protein_g: Number(protein),
        fat_g: Number(fat),
        carbs_g: Number(carbs),
        fiber_g: fiber === "" ? null : Number(fiber),
        sodium_mg: sodium === "" ? null : Number(sodium),
        calories: Number(calories),
      });
      if (r.ok) setHidden(true);
      else setError(r.error ?? "Falha ao corrigir");
    });
  }

  function handleDelete() {
    if (!confirm(`Remover "${item.name}" do catálogo? Esta ação não pode ser desfeita.`)) return;
    setError(null);
    startTransition(async () => {
      const r = await deleteItem(item.id);
      if (r.ok) setHidden(true);
      else setError(r.error ?? "Falha ao remover");
    });
  }

  function handleApplyAi(applyName: boolean, applyMacros: boolean) {
    if (!aiSuggestion) return;
    setError(null);
    startTransition(async () => {
      const r = await applyAiSuggestion({
        suggestion_id: aiSuggestion.id,
        food_id: item.id,
        apply_name: applyName,
        apply_macros: applyMacros,
      });
      if (r.ok) setHidden(true);
      else setError(r.error ?? "Falha ao aplicar sugestão IA");
    });
  }

  function handleRejectAi() {
    if (!aiSuggestion) return;
    const reason = prompt("Motivo da rejeição (opcional):") ?? undefined;
    setError(null);
    startTransition(async () => {
      const r = await rejectAiSuggestion(aiSuggestion.id, reason);
      if (!r.ok) setError(r.error ?? "Falha ao rejeitar sugestão IA");
    });
  }

  function autoCalories(): number {
    return Math.round(protein * 4 + fat * 9 + carbs * 4);
  }

  return (
    <article
      className="rounded-card border border-[var(--color-border)] p-4 flex gap-4"
      style={{ background: "var(--color-bg2)" }}
    >
      {/* Image */}
      <div className="w-24 h-24 flex-shrink-0 rounded-md overflow-hidden bg-background border border-[var(--color-border)] flex items-center justify-center">
        {item.image_url ? (

          <img
            src={item.image_url}
            alt={item.name}
            loading="lazy"
            decoding="async"
            className="max-w-full max-h-full object-contain p-1"
          />
        ) : (
          <span className="text-[10px] uppercase tracking-widest text-text-muted/40 text-center px-1">
            Sem imagem
          </span>
        )}
      </div>

      {/* Body */}
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2 mb-1">
          <div className="min-w-0">
            <p className="text-sm font-medium text-text-primary truncate">{item.name}</p>
            <p className="text-[11px] text-text-muted">
              {item.brand && <span className="font-medium">{item.brand} · </span>}
              {item.category ?? "—"} · {formatPortionRef(item)}
            </p>
          </div>
        </div>

        {/* Audit flags */}
        {flags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-3">
            {flags.map((f, i) => {
              const meta = flagLabels[f.code];
              if (!meta) return null;
              const detail = formatFlagDetail(f);
              return (
                <span
                  key={`${f.code}-${i}`}
                  className={`inline-flex items-center text-[10px] font-medium rounded px-1.5 py-0.5 border ${
                    meta.severity === "error"
                      ? "bg-danger/10 border-danger/30 text-danger"
                      : "bg-[#EAB308]/10 border-[#EAB308]/30 text-[#EAB308]"
                  }`}
                >
                  {meta.label}
                  {detail && <span className="opacity-70 ml-1">· {detail}</span>}
                </span>
              );
            })}
          </div>
        )}

        {/* Sugestão IA */}
        {aiSuggestion && !editing && (
          <div
            className="mb-3 rounded-md border p-3 text-[11px]"
            style={{
              borderColor: "rgb(168 85 247 / 0.35)",
              background: "rgb(168 85 247 / 0.06)",
            }}
          >
            <div className="flex items-center gap-1.5 mb-1.5">
              <Sparkles size={12} className="text-purple-400" />
              <span className="font-semibold text-purple-300">
                Sugestão IA
              </span>
              <span className="text-text-muted/70 ml-auto">
                {aiSuggestion.reviewer_model.replace("anthropic/", "")} · conf {Math.round(aiSuggestion.confidence * 100)}%
              </span>
            </div>
            {aiSuggestion.reasoning && (
              <p className="text-text-muted leading-relaxed mb-2">{aiSuggestion.reasoning}</p>
            )}
            {!aiSuggestion.name_ok && aiSuggestion.suggested_name && (
              <div className="mb-2">
                <span className="text-text-muted/70">Nome: </span>
                <span className="text-text-primary line-through opacity-60">{item.name}</span>
                <span className="text-text-muted mx-1">→</span>
                <span className="text-purple-300 font-medium">{aiSuggestion.suggested_name}</span>
              </div>
            )}
            {aiSuggestion.suggested_macros && (
              <div className="mb-2">
                <span className="text-text-muted/70 block mb-1">Macros sugeridos (assessment: {aiSuggestion.macros_assessment}):</span>
                <div className="grid grid-cols-6 gap-2 tabular-nums text-text-primary">
                  <MacroDiff label="kcal" current={Number(item.calories)} suggested={aiSuggestion.suggested_macros.kcal} />
                  <MacroDiff label="P" current={Number(item.protein_g)} suggested={aiSuggestion.suggested_macros.protein_g} />
                  <MacroDiff label="L" current={Number(item.fat_g)} suggested={aiSuggestion.suggested_macros.fat_g} />
                  <MacroDiff label="C" current={Number(item.carbs_g)} suggested={aiSuggestion.suggested_macros.carbs_g} />
                  <MacroDiff label="Fib" current={item.fiber_g === null ? null : Number(item.fiber_g)} suggested={aiSuggestion.suggested_macros.fiber_g} />
                  <MacroDiff label="Na" current={item.sodium_mg === null ? null : Number(item.sodium_mg)} suggested={aiSuggestion.suggested_macros.sodium_mg} unit="mg" />
                </div>
              </div>
            )}
            {/* Links de verificação — admin abre, confere a fonte e decide */}
            {aiSuggestion.verification_links && aiSuggestion.verification_links.length > 0 && (
              <div className="mb-2 pt-2 border-t border-purple-400/15">
                <p className="text-[10px] uppercase tracking-widest text-text-muted/60 mb-1.5">
                  Conferir nas fontes
                </p>
                <div className="flex flex-wrap gap-1">
                  {aiSuggestion.verification_links.map((link) => (
                    <a
                      key={link.url}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={link.description}
                      className="inline-flex items-center gap-1 text-[10px] font-medium rounded px-2 py-0.5 border border-purple-400/25 text-purple-200/90 hover:border-purple-400/50 hover:text-purple-100 hover:bg-purple-400/10 transition-colors"
                    >
                      {link.label} ↗
                    </a>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-1.5 mt-2">
              {!aiSuggestion.name_ok && aiSuggestion.suggested_name && (
                <button
                  onClick={() => handleApplyAi(true, false)}
                  disabled={pending}
                  className="inline-flex items-center gap-1 text-[10px] font-medium rounded px-2 py-1 transition-colors disabled:opacity-60"
                  style={{ background: "rgb(168 85 247 / 0.2)", color: "rgb(196 167 244)" }}
                >
                  <Check size={10} /> Aplicar nome
                </button>
              )}
              {aiSuggestion.suggested_macros && (
                <button
                  onClick={() => handleApplyAi(false, true)}
                  disabled={pending}
                  className="inline-flex items-center gap-1 text-[10px] font-medium rounded px-2 py-1 transition-colors disabled:opacity-60"
                  style={{ background: "rgb(168 85 247 / 0.2)", color: "rgb(196 167 244)" }}
                >
                  <Check size={10} /> Aplicar macros
                </button>
              )}
              {!aiSuggestion.name_ok && aiSuggestion.suggested_name && aiSuggestion.suggested_macros && (
                <button
                  onClick={() => handleApplyAi(true, true)}
                  disabled={pending}
                  className="inline-flex items-center gap-1 text-[10px] font-medium rounded px-2 py-1 transition-colors disabled:opacity-60"
                  style={{ background: "rgb(168 85 247 / 0.3)", color: "rgb(216 187 254)" }}
                >
                  <Check size={10} /> Aplicar tudo
                </button>
              )}
              <button
                onClick={handleRejectAi}
                disabled={pending}
                className="inline-flex items-center gap-1 text-[10px] font-medium rounded px-2 py-1 transition-colors disabled:opacity-60 bg-background border border-[var(--color-border)] text-text-muted hover:text-text-primary ml-auto"
              >
                <X size={10} /> Rejeitar IA
              </button>
            </div>
          </div>
        )}

        {!editing ? (
          <>
            {/* Read-only macros */}
            <div className="grid grid-cols-6 gap-2 text-xs tabular-nums mb-3">
              <Macro label="P" value={`${Number(item.protein_g).toFixed(1)} g`} />
              <Macro label="L" value={`${Number(item.fat_g).toFixed(1)} g`} />
              <Macro label="C" value={`${Number(item.carbs_g).toFixed(1)} g`} />
              <Macro label="Fibra" value={item.fiber_g !== null ? `${Number(item.fiber_g).toFixed(1)} g` : "—"} />
              <Macro label="Sódio" value={item.sodium_mg !== null ? `${Math.round(Number(item.sodium_mg))} mg` : "—"} />
              <Macro label="kcal" value={Math.round(Number(item.calories)).toString()} />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={handleApprove}
                disabled={pending}
                className="inline-flex items-center gap-1.5 text-[11px] font-medium bg-brand-primary text-on-primary rounded-input px-3 py-1.5 active:scale-[0.98] transition-transform disabled:opacity-60"
              >
                {pending ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
                Aprovar
              </button>
              <button
                onClick={() => setEditing(true)}
                disabled={pending}
                className="inline-flex items-center gap-1.5 text-[11px] font-medium bg-background border border-[var(--color-border)] text-text-muted hover:text-text-primary hover:border-[var(--color-border-mid)] rounded-input px-3 py-1.5 transition-colors"
              >
                <Pencil size={12} />
                Corrigir
              </button>
              <button
                onClick={handleDelete}
                disabled={pending}
                className="inline-flex items-center gap-1.5 text-[11px] font-medium bg-background border border-danger/30 text-danger/80 hover:text-danger hover:border-danger/50 rounded-input px-3 py-1.5 transition-colors ml-auto"
              >
                <Trash2 size={12} />
                Remover
              </button>
            </div>
          </>
        ) : (
          <>
            {/* Edit form */}
            <div className="grid grid-cols-3 gap-2 mb-3">
              <Field label="Proteína (g)">
                <input type="number" step="0.1" value={protein}
                  onChange={(e) => setProtein(Number(e.target.value))} className="inp" />
              </Field>
              <Field label="Gordura (g)">
                <input type="number" step="0.1" value={fat}
                  onChange={(e) => setFat(Number(e.target.value))} className="inp" />
              </Field>
              <Field label="Carb (g)">
                <input type="number" step="0.1" value={carbs}
                  onChange={(e) => setCarbs(Number(e.target.value))} className="inp" />
              </Field>
              <Field label="Fibra (g)">
                <input type="number" step="0.1" value={fiber}
                  onChange={(e) => setFiber(e.target.value)} className="inp" />
              </Field>
              <Field label="Sódio (mg)">
                <input type="number" step="1" value={sodium}
                  onChange={(e) => setSodium(e.target.value)} className="inp" />
              </Field>
              <Field label="kcal">
                <input type="number" step="1" value={calories}
                  onChange={(e) => setCalories(Number(e.target.value))} className="inp" />
              </Field>
            </div>
            <p className="text-[10px] text-text-muted mb-3">
              Atwater recalculado: <strong className="text-text-primary">{autoCalories()} kcal</strong>
              {" "}(P×4 + C×4 + L×9). Use como referência.
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={handleCorrect}
                disabled={pending}
                className="inline-flex items-center gap-1.5 text-[11px] font-medium bg-brand-primary text-on-primary rounded-input px-3 py-1.5 active:scale-[0.98] transition-transform disabled:opacity-60"
              >
                {pending ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
                Salvar e aprovar
              </button>
              <button
                onClick={() => setEditing(false)}
                disabled={pending}
                className="inline-flex items-center gap-1.5 text-[11px] font-medium bg-background border border-[var(--color-border)] text-text-muted hover:text-text-primary rounded-input px-3 py-1.5 transition-colors"
              >
                <X size={12} />
                Cancelar
              </button>
            </div>
          </>
        )}

        {error && (
          <p className="text-[11px] text-danger bg-danger/10 border border-danger/30 rounded-input px-2 py-1 mt-2">
            {error}
          </p>
        )}
      </div>
    </article>
  );
}

function Macro({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-widest text-text-muted/60">{label}</p>
      <p className="text-text-primary font-medium">{value}</p>
    </div>
  );
}

function MacroDiff({
  label,
  current,
  suggested,
  unit = "g",
}: {
  label: string;
  current: number | null;
  suggested: number | null;
  unit?: string;
}) {
  const c = current === null ? null : Math.round(current * 10) / 10;
  const s = suggested === null ? null : Math.round(suggested * 10) / 10;
  const changed = c !== s;
  const fmt = (n: number | null) => (n === null ? "—" : `${n}${unit === "g" ? "" : ""}`);
  return (
    <div>
      <p className="text-[9px] uppercase tracking-widest text-text-muted/60">{label}</p>
      <p className={`text-[10px] tabular-nums ${changed ? "text-purple-300 font-medium" : "text-text-muted"}`}>
        {fmt(c)} → {fmt(s)}
      </p>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-[10px] uppercase tracking-widest text-text-muted block mb-1">{label}</span>
      {children}
    </label>
  );
}

function formatFlagDetail(f: AuditFlag): string {
  if ("value" in f) return String(f.value);
  if ("from" in f && "to" in f) return `${f.from} → ${f.to}`;
  if ("stated" in f && "atwater" in f) return `${f.stated} vs ${f.atwater}`;
  return "";
}
