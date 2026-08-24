"use client";

// Apex Vision v1 — modal de revisão após scan bem-sucedido.
// User vê items detectados, edita quantidades, escolhe meal_slot, salva.

import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { X, Check, Loader2, AlertCircle, Camera, Utensils, Coffee, Cookie, Moon, MoreHorizontal } from "lucide-react";
import { VisionItemRow } from "./vision-item-row";
import { MEAL_SLOTS, type MealSlot, type VisionEnrichedItem, type VisionScanResponse } from "@/lib/vision/types";

interface Props {
  scan: VisionScanResponse;
  onClose: () => void;
  onRetake: () => void;
  onSaved: (foodLogId: string) => void;
}

const MEAL_LABELS: Record<MealSlot, { label: string; icon: typeof Coffee }> = {
  cafe: { label: "Café", icon: Coffee },
  almoco: { label: "Almoço", icon: Utensils },
  lanche: { label: "Lanche", icon: Cookie },
  jantar: { label: "Jantar", icon: Moon },
  outro: { label: "Outro", icon: MoreHorizontal },
};

export function VisionResultModal({ scan, onClose, onRetake, onSaved }: Props) {
  const [items, setItems] = useState<VisionEnrichedItem[]>(scan.items);
  const [mealSlot, setMealSlot] = useState<MealSlot>(scan.meal_slot_guess);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // Recompute totals quando items mudam
  const totals = useMemo(() => {
    return items.reduce(
      (acc, it) => {
        const scale = it.qty_g / 100;
        return {
          kcal: acc.kcal + it.per_100g.kcal * scale,
          protein_g: acc.protein_g + it.per_100g.protein_g * scale,
          carb_g: acc.carb_g + it.per_100g.carb_g * scale,
          fat_g: acc.fat_g + it.per_100g.fat_g * scale,
        };
      },
      { kcal: 0, protein_g: 0, carb_g: 0, fat_g: 0 },
    );
  }, [items]);

  function updateQty(idx: number, newQty: number) {
    setItems((prev) => {
      const next = [...prev];
      const item = next[idx];
      const scale = newQty / 100;
      next[idx] = {
        ...item,
        qty_g: newQty,
        computed: {
          kcal: item.per_100g.kcal * scale,
          protein_g: item.per_100g.protein_g * scale,
          carb_g: item.per_100g.carb_g * scale,
          fat_g: item.per_100g.fat_g * scale,
        },
      };
      return next;
    });
  }

  function removeItem(idx: number) {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSave() {
    if (items.length === 0) {
      setErr("Adicione pelo menos um item.");
      return;
    }
    setSaving(true);
    setErr(null);
    try {
      const r = await fetch("/api/vision/save", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          items: items.map((it) => ({
            name: it.name,
            qty_g: it.qty_g,
            library_id: it.matched?.library_id ?? null,
            per_100g: it.per_100g,
          })),
          meal_slot: mealSlot,
          image_path: scan.image_path,
          image_hash: scan.image_hash,
          inference_ms: scan.inference_ms,
          confidence_avg: scan.confidence_avg,
          notes: scan.notes,
        }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error ?? `http_${r.status}`);
      onSaved(data.food_log_id);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
      setSaving(false);
    }
  }

  if (typeof window === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vision-result-title"
    >
      <div className="relative w-full sm:max-w-lg max-h-[90vh] overflow-y-auto bg-[var(--color-bg,#1a1a1f)] sm:rounded-3xl rounded-t-3xl border border-[var(--color-border)] flex flex-col">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-[var(--color-bg,#1a1a1f)]/95 backdrop-blur-md border-b border-[var(--color-border)] px-5 py-4 flex items-center justify-between">
          <div>
            <h2
              id="vision-result-title"
              className="font-syne text-xl font-medium text-[var(--color-text)] leading-none"
            >
              Refeição detectada
            </h2>
            <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--color-faint)] mt-1">
              Apex Vision · {scan.items.length} {scan.items.length === 1 ? "item" : "itens"} · confiança média {(scan.confidence_avg * 100).toFixed(0)}%
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="h-9 w-9 rounded-full border border-[var(--color-border)] flex items-center justify-center text-[var(--color-muted)] hover:bg-[var(--material-card)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Total destaque */}
        <div className="mx-5 mt-5 mb-4 rounded-2xl border border-brand-primary/30 bg-brand-primary-soft-10 p-4">
          <div className="text-[10px] font-mono uppercase tracking-wider text-brand-primary mb-1">
            Total estimado
          </div>
          <div className="flex items-baseline gap-2">
            <span
              className="font-syne text-4xl font-medium text-[var(--color-text)]"
              style={{ letterSpacing: "-0.03em" }}
            >
              {Math.round(totals.kcal)}
            </span>
            <span className="text-sm text-[var(--color-muted)]">kcal</span>
          </div>
          <div className="text-xs text-[var(--color-muted)] mt-2 font-mono">
            P {Math.round(totals.protein_g)}g · C {Math.round(totals.carb_g)}g · G {Math.round(totals.fat_g)}g
          </div>
        </div>

        {/* Meal slot picker */}
        <div className="px-5 mb-4">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--color-faint)] mb-2">
            Refeição
          </div>
          <div className="grid grid-cols-5 gap-2">
            {MEAL_SLOTS.map((slot) => {
              const { label, icon: Icon } = MEAL_LABELS[slot];
              const active = slot === mealSlot;
              return (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setMealSlot(slot)}
                  className={`flex flex-col items-center gap-1 py-2 rounded-xl border transition ${
                    active
                      ? "border-brand-primary bg-brand-primary-soft-15 text-brand-primary"
                      : "border-[var(--color-border)] text-[var(--color-muted)] hover:border-[var(--color-border-mid)]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="text-[10px] font-medium">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Items list */}
        <div className="px-5 space-y-2 mb-5">
          {items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--color-border)] p-6 text-center text-sm text-[var(--color-muted)]">
              Nenhum item. Refaça a foto pra detectar novamente.
            </div>
          ) : (
            items.map((it, idx) => (
              <VisionItemRow
                key={`${it.name}-${idx}`}
                item={it}
                onQtyChange={(qty) => updateQty(idx, qty)}
                onRemove={() => removeItem(idx)}
              />
            ))
          )}
        </div>

        {err && (
          <div className="mx-5 mb-4 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300 flex items-start gap-2">
            <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
            <span>{err}</span>
          </div>
        )}

        {/* Actions footer */}
        <div className="sticky bottom-0 bg-[var(--color-bg,#1a1a1f)]/95 backdrop-blur-md border-t border-[var(--color-border)] px-5 py-4 flex items-center gap-3">
          <button
            type="button"
            onClick={onRetake}
            disabled={saving}
            className="flex items-center justify-center gap-2 h-11 px-4 rounded-full border border-[var(--color-border)] text-sm text-[var(--color-muted)] hover:bg-[var(--material-card)] disabled:opacity-50"
          >
            <Camera className="h-4 w-4" />
            Refazer foto
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || items.length === 0}
            className="flex-1 flex items-center justify-center gap-2 h-11 rounded-full bg-brand-primary text-app-bg font-semibold disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Salvando…
              </>
            ) : (
              <>
                <Check className="h-4 w-4" strokeWidth={3} />
                Salvar refeição
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
