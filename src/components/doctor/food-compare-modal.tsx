"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowDown, ArrowUp, Minus, X } from "lucide-react";
import type { Tables } from "@/types/database";
import { brandFaviconUrl, brandLocalLogoUrl } from "@/lib/food-library/brand-domains";

type Food = Tables<"food_library">;

interface Props {
  foods: Food[];
  onClose: () => void;
  onRemove: (id: string) => void;
}

const MACRO_COLORS = {
  protein: "212 245 106",
  carbs: "245 158 11",
  fat: "236 72 153",
} as const;

/** Per 100g normalization pra comparar entries com ref_weight diferente. */
function per100g(food: Food, key: keyof Food): number {
  const ref = Number(food.ref_weight_g) || 100;
  const v = Number(food[key as "calories"]) || 0;
  return (v / ref) * 100;
}

interface Metric {
  key: keyof Food;
  label: string;
  unit: string;
  /** Direção considerada "melhor" — útil pra colorir.
   *  "high" = maior é melhor (proteína, fibra)
   *  "low" = menor é melhor (sódio, açúcar)
   *  "neutral" = depende do objetivo (kcal, gordura, carb) */
  direction: "high" | "low" | "neutral";
  decimals: number;
}

const METRICS: Metric[] = [
  { key: "calories", label: "Calorias", unit: "kcal", direction: "neutral", decimals: 0 },
  { key: "protein_g", label: "Proteína", unit: "g", direction: "high", decimals: 1 },
  { key: "carbs_g", label: "Carboidratos", unit: "g", direction: "neutral", decimals: 1 },
  { key: "fat_g", label: "Gorduras", unit: "g", direction: "neutral", decimals: 1 },
  { key: "fiber_g", label: "Fibras", unit: "g", direction: "high", decimals: 1 },
  { key: "sodium_mg", label: "Sódio", unit: "mg", direction: "low", decimals: 0 },
];

export function FoodCompareModal({ foods, onClose, onRemove }: Props) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  // Scroll-lock — mount/unmount apenas. Não captura prevOverflow (causa stuck
  // em "hidden" após re-runs por onClose mudar). Sempre restaura pra "".
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  // Keyboard separado — pode re-registrar livremente quando onClose mudar.
  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === "Escape") onClose(); }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Pre-computa valores per 100g pra todas as métricas
  const data = useMemo(() => {
    return foods.map((f) => {
      const values: Record<string, number> = {};
      for (const m of METRICS) values[m.key as string] = per100g(f, m.key);
      return { food: f, values };
    });
  }, [foods]);

  /** Encontra o "vencedor" de uma métrica (considerando direction). */
  function bestValue(metric: Metric): number | null {
    const vals = data.map((d) => d.values[metric.key as string]).filter((v) => Number.isFinite(v));
    if (vals.length === 0 || metric.direction === "neutral") return null;
    return metric.direction === "high" ? Math.max(...vals) : Math.min(...vals);
  }
  function worstValue(metric: Metric): number | null {
    const vals = data.map((d) => d.values[metric.key as string]).filter((v) => Number.isFinite(v));
    if (vals.length === 0 || metric.direction === "neutral") return null;
    return metric.direction === "high" ? Math.min(...vals) : Math.max(...vals);
  }

  if (!mounted) return null;

  return createPortal(
    <div
      data-design="2.0"
      className="fixed inset-0 z-[100] flex items-start justify-center p-4 sm:p-8 overflow-y-auto bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative rounded-card border border-[rgb(var(--color-primary-rgb)/0.22)] w-full max-w-5xl my-auto overflow-hidden animate-[food-compare-in_260ms_cubic-bezier(.2,.8,.2,1)] shadow-[0_40px_140px_rgba(0,0,0,0.62)]"
        onClick={(e) => e.stopPropagation()}
        style={{ background: "linear-gradient(135deg, rgba(255,255,255,0.055), rgba(255,255,255,0.025) 42%, rgba(0,0,0,0.68))" }}
      >
        <style>{`@keyframes food-compare-in{from{opacity:0;transform:translateY(18px) scale(.97);filter:blur(8px)}to{opacity:1;transform:translateY(0) scale(1);filter:blur(0)}}`}</style>
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[rgb(var(--color-primary-rgb)/0.75)] to-transparent" />
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-10 w-8 h-8 flex items-center justify-center rounded-full bg-background/80 hover:bg-background border border-[var(--color-border)] text-text-muted hover:text-text-primary transition-colors"
          aria-label="Fechar"
        >
          <X size={16} />
        </button>

        <div className="p-6 space-y-5">
          <header>
            <h2 className="text-xl font-syne font-bold text-text-primary leading-tight" style={{ letterSpacing: "-0.02em" }}>
              Comparar {foods.length} alimento{foods.length === 1 ? "" : "s"}
            </h2>
            <p className="text-xs text-text-muted mt-1">
              Valores normalizados <strong>por 100g</strong>. Verde = melhor opção pro nutriente; vermelho = pior. Neutros (kcal/carb/gordura) não são coloridos pq dependem do objetivo do plano.
            </p>
          </header>

          {/* Cards header: imagem + nome + brand */}
          <div className={`grid gap-3 ${foods.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}>
            {data.map(({ food }) => (
              <FoodHeader key={food.id} food={food} onRemove={() => onRemove(food.id)} />
            ))}
          </div>

          {/* Tabela comparativa */}
          <div className="rounded-card border border-[var(--color-border)] bg-background/70 overflow-hidden backdrop-blur">
            <div className="px-4 py-2.5 border-b border-[var(--color-border)] flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-widest text-text-primary font-semibold">
                Tabela nutricional
              </span>
              <span className="text-[10px] text-text-muted">por 100g</span>
            </div>
            <div className="divide-y divide-[var(--color-hairline)]">
              {METRICS.map((metric) => {
                const best = bestValue(metric);
                const worst = worstValue(metric);
                return (
                  <div
                    key={metric.key as string}
                    className={`grid gap-3 px-4 py-2.5 items-center ${foods.length === 2 ? "grid-cols-[140px_1fr_1fr]" : "grid-cols-[140px_1fr_1fr_1fr]"}`}
                  >
                    <div>
                      <p className="text-xs text-text-primary font-medium">{metric.label}</p>
                      {metric.direction !== "neutral" && (
                        <p className="text-[9px] uppercase tracking-widest text-text-muted/60 mt-0.5">
                          {metric.direction === "high" ? "↑ mais é melhor" : "↓ menos é melhor"}
                        </p>
                      )}
                    </div>
                    {data.map(({ food, values }) => {
                      const v = values[metric.key as string];
                      const isBest = best !== null && Math.abs(v - best) < 0.01 && best !== worst;
                      const isWorst = worst !== null && Math.abs(v - worst) < 0.01 && best !== worst;
                      return (
                        <CompareCell
                          key={food.id}
                          value={v}
                          unit={metric.unit}
                          decimals={metric.decimals}
                          isBest={isBest}
                          isWorst={isWorst}
                        />
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Macro distribution bars side-by-side */}
          <div className="space-y-2">
            <span className="text-[10px] uppercase tracking-widest text-text-muted/70">
              Distribuição calórica
            </span>
            <div className={`grid gap-3 ${foods.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}>
              {data.map(({ food, values }) => {
                const protein = values["protein_g"];
                const fat = values["fat_g"];
                const carbs = values["carbs_g"];
                const totalKcal = protein * 4 + fat * 9 + carbs * 4;
                const pPct = totalKcal > 0 ? (protein * 4 / totalKcal) * 100 : 0;
                const fPct = totalKcal > 0 ? (fat * 9 / totalKcal) * 100 : 0;
                const cPct = totalKcal > 0 ? (carbs * 4 / totalKcal) * 100 : 0;
                return (
                  <div key={food.id} className="space-y-1.5">
                    <div className="flex h-2 rounded-full overflow-hidden bg-[var(--color-hairline)]/30">
                      {pPct > 0 && <div style={{ width: `${pPct}%`, background: `rgb(${MACRO_COLORS.protein})` }} />}
                      {fPct > 0 && <div style={{ width: `${fPct}%`, background: `rgb(${MACRO_COLORS.fat})` }} />}
                      {cPct > 0 && <div style={{ width: `${cPct}%`, background: `rgb(${MACRO_COLORS.carbs})` }} />}
                    </div>
                    <div className="flex items-center gap-2 text-[10px] tabular-nums">
                      <span style={{ color: `rgb(${MACRO_COLORS.protein})` }}>P {Math.round(pPct)}%</span>
                      <span style={{ color: `rgb(${MACRO_COLORS.fat})` }}>L {Math.round(fPct)}%</span>
                      <span style={{ color: `rgb(${MACRO_COLORS.carbs})` }}>C {Math.round(cPct)}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function FoodHeader({ food, onRemove }: { food: Food; onRemove: () => void }) {
  const localLogo = food.brand ? brandLocalLogoUrl(food.brand) : null;
  const fav = food.brand ? brandFaviconUrl(food.brand) : null;
  const brandLogo = localLogo || fav;

  return (
    <div className="rounded-card border border-[var(--color-border)] bg-background overflow-hidden relative">
      <button
        onClick={onRemove}
        className="absolute top-1.5 right-1.5 z-10 w-6 h-6 flex items-center justify-center rounded-full bg-surface/80 backdrop-blur text-text-muted hover:text-danger transition-colors"
        title="Remover desta comparação"
        aria-label="Remover"
      >
        <X size={11} />
      </button>
      {food.image_url ? (
        <div className="aspect-square bg-[var(--color-bg2)] flex items-center justify-center">
          { }
          <img
            src={food.image_url}
            alt={food.name}
            loading="lazy"
            decoding="async"
            className="max-w-full max-h-full object-contain p-3"
          />
        </div>
      ) : (
        <div className="aspect-square bg-gradient-to-br from-[var(--color-bg2)] to-background flex items-center justify-center text-text-muted/30 text-[10px] uppercase tracking-widest">
          Sem foto
        </div>
      )}
      <div className="p-3 space-y-1">
        <p className="text-sm font-medium text-text-primary line-clamp-2 leading-tight">
          {food.name}
        </p>
        <div className="flex items-center gap-1.5 flex-wrap">
          {food.brand && (
            <span className="inline-flex items-center gap-1 text-[9px] uppercase tracking-wider rounded px-1.5 py-0.5 bg-[var(--color-bg2)] border border-[var(--color-border)] text-text-muted">
              {brandLogo && (

                <img src={brandLogo} alt="" width={9} height={9} loading="lazy" className="rounded-sm flex-shrink-0 object-contain" />
              )}
              {food.brand}
            </span>
          )}
          {food.category && (
            <span className="text-[9px] uppercase tracking-wider text-text-muted/60">
              {food.category}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function CompareCell({
  value, unit, decimals, isBest, isWorst,
}: {
  value: number;
  unit: string;
  decimals: number;
  isBest: boolean;
  isWorst: boolean;
}) {
  const formatted = decimals === 0 ? Math.round(value).toString() : value.toFixed(decimals);
  const Icon = isBest ? ArrowUp : isWorst ? ArrowDown : Minus;
  const color = isBest
    ? "rgb(212 245 106)"      // green-500 — vencedor
    : isWorst
      ? "rgb(239 68 68)"    // red-500 — pior
      : "var(--color-muted)";
  return (
    <div className={`text-right tabular-nums rounded-input px-2 py-1 transition-colors ${isBest ? "bg-brand-primary-soft-10 shadow-[inset_0_0_0_1px_rgb(var(--color-primary-rgb)/0.12)]" : isWorst ? "bg-danger/5" : ""}`}>
      <p className={`text-base font-semibold ${isBest || isWorst ? "" : "text-text-primary"}`} style={{ color: isBest || isWorst ? color : undefined }}>
        {formatted}
        <span className="text-[10px] font-normal text-text-muted/60 ml-0.5">{unit}</span>
      </p>
      {(isBest || isWorst) && (
        <p className="text-[9px] uppercase tracking-widest mt-0.5 inline-flex items-center gap-0.5" style={{ color }}>
          <Icon size={9} />
          {isBest ? "melhor" : "pior"}
        </p>
      )}
    </div>
  );
}
