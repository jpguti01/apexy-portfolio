// src/components/doctor/prescription-builder/nutrition/food-row.tsx
"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Copy, Minus, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { brandFaviconUrl, brandLocalLogoUrl } from "@/lib/food-library/brand-domains";
import { recalcFromWeight, type Food } from "./types";
import { UNITS } from "./catalogs";
import { FoodMacroPanel } from "./food-macro-panel";

interface Props {
  food: Food;
  onChange: (f: Food) => void;
  onDelete: () => void;
  onDuplicate: () => void;
  qtyRefCallback?: (el: HTMLInputElement | null) => void;
}

const MACRO_COLORS = {
  protein: "212 245 106",
  carbs: "245 158 11",
  fat: "236 72 153",
} as const;

const QUICK_PORTIONS = [25, 50, 100, 150, 200, 250];

export function FoodRow({ food, onChange, onDelete, onDuplicate, qtyRefCallback }: Props) {
  const set = <K extends keyof Food>(k: K, v: Food[K]) => onChange({ ...food, [k]: v });
  const [showQuick, setShowQuick] = useState(false);

  const isLibrarySourced = food.sourcedFromLibrary && Number(food.baseWeight) > 0;
  const protein = Number(food.protein) || 0;
  const fat = Number(food.fat) || 0;
  const carbs = Number(food.carbs) || 0;
  const totalKcal = protein * 4 + fat * 9 + carbs * 4;
  const pPct = totalKcal > 0 ? (protein * 4 / totalKcal) * 100 : 0;
  const fPct = totalKcal > 0 ? (fat * 9 / totalKcal) * 100 : 0;
  const cPct = totalKcal > 0 ? (carbs * 4 / totalKcal) * 100 : 0;

  const localLogo = food.brand ? brandLocalLogoUrl(food.brand) : null;
  const fav = food.brand ? brandFaviconUrl(food.brand) : null;
  const brandLogo = localLogo || fav;

  /** Atualiza weight e — quando library-sourced — recalcula macros proporcionalmente. */
  function updateWeight(newWeight: string | number) {
    if (isLibrarySourced) {
      onChange(recalcFromWeight(food, newWeight));
    } else {
      set("weight", String(newWeight));
    }
  }

  function step(delta: number) {
    const cur = Number(food.weight) || Number(food.baseWeight) || 100;
    const next = Math.max(0, cur + delta);
    updateWeight(next);
  }

  return (
    <div className="border-b border-[var(--color-hairline)] last:border-b-0 group">
      <div className="flex items-start gap-3 px-3 py-2.5">
        {/* Avatar */}
        <div className="w-11 h-11 flex-shrink-0 rounded-md overflow-hidden bg-background border border-[var(--color-border)] flex items-center justify-center">
          {food.imageUrl ? (

            <img
              src={food.imageUrl}
              alt=""
              loading="lazy"
              decoding="async"
              className="max-w-full max-h-full object-contain p-0.5"
            />
          ) : (
            <span className="text-[8px] uppercase tracking-widest text-text-muted/40">—</span>
          )}
        </div>

        {/* Conteúdo */}
        <div className="min-w-0 flex-1 space-y-1.5">
          {/* Nome + brand */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <input
              type="text"
              value={food.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="Nome do alimento"
              className="bg-transparent text-sm text-text-primary placeholder:text-text-muted/50 outline-none min-w-0 flex-1"
            />
            {food.brand && (
              <span className="inline-flex items-center gap-1 text-[9px] uppercase tracking-wider rounded px-1 py-0.5 flex-shrink-0 bg-[var(--color-bg2)] border border-[var(--color-border)] text-text-muted">
                {brandLogo && (

                  <img src={brandLogo} alt="" width={9} height={9} loading="lazy" className="rounded-sm flex-shrink-0 object-contain" />
                )}
                {food.brand}
              </span>
            )}
          </div>

          {/* Macro bar inline */}
          {totalKcal > 0 && (
            <div className="flex h-1.5 rounded-full overflow-hidden bg-[var(--color-hairline)]/40">
              {pPct > 0 && <div style={{ width: `${pPct}%`, background: `rgb(${MACRO_COLORS.protein})` }} />}
              {fPct > 0 && <div style={{ width: `${fPct}%`, background: `rgb(${MACRO_COLORS.fat})` }} />}
              {cPct > 0 && <div style={{ width: `${cPct}%`, background: `rgb(${MACRO_COLORS.carbs})` }} />}
            </div>
          )}

          {/* Macros + meta linha */}
          <div className="flex items-center gap-2 flex-wrap text-[10px] tabular-nums">
            {totalKcal > 0 ? (
              <>
                <span style={{ color: `rgb(${MACRO_COLORS.protein})` }}>P {protein.toFixed(1)}g</span>
                <span style={{ color: `rgb(${MACRO_COLORS.fat})` }}>L {fat.toFixed(1)}g</span>
                <span style={{ color: `rgb(${MACRO_COLORS.carbs})` }}>C {carbs.toFixed(1)}g</span>
                <span className="text-text-muted">·</span>
              </>
            ) : null}
            <span className="text-text-primary font-semibold">{Math.round(Number(food.calories) || 0)} kcal</span>
            {food.category && <span className="text-text-muted/60">· {food.category}</span>}
            {isLibrarySourced && (
              <span className="text-text-muted/50 italic">
                base: {food.baseWeight}g · {Math.round(Number(food.baseCalories) || 0)} kcal
              </span>
            )}
          </div>
        </div>

        {/* Controles de quantidade — stepper */}
        <div className="flex flex-col items-end gap-1 flex-shrink-0">
          <div className="flex items-center gap-1 bg-background border border-[var(--color-border)] rounded-input">
            <button
              type="button"
              onClick={() => step(-10)}
              className="w-7 h-7 flex items-center justify-center text-text-muted hover:text-text-primary border-r border-[var(--color-border)] disabled:opacity-30"
              disabled={Number(food.weight) <= 0}
              title="-10g"
            >
              <Minus size={11} />
            </button>
            <input
              ref={qtyRefCallback}
              type="number"
              min="0"
              step="1"
              value={food.weight}
              onChange={(e) => updateWeight(e.target.value)}
              onFocus={() => setShowQuick(true)}
              onBlur={() => setTimeout(() => setShowQuick(false), 150)}
              placeholder="g"
              className="num-no-spin w-16 bg-transparent text-xs text-text-primary text-center focus:outline-none tabular-nums py-1"
            />
            <button
              type="button"
              onClick={() => step(10)}
              className="w-7 h-7 flex items-center justify-center text-text-muted hover:text-text-primary border-l border-[var(--color-border)]"
              title="+10g"
            >
              <Plus size={11} />
            </button>
          </div>
          <div className="flex items-center gap-1">
            <select
              value={food.unit}
              onChange={(e) => set("unit", e.target.value)}
              className="bg-background border border-[var(--color-border)] rounded px-1 py-0.5 text-[10px] text-text-muted focus:outline-none focus:text-text-primary"
            >
              {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
          </div>
        </div>

        {/* Ações */}
        <div className="flex items-center gap-0.5 flex-shrink-0">
          <button
            type="button"
            onClick={() => set("expanded", !food.expanded)}
            title={food.expanded ? "Ocultar macros" : "Editar macros"}
            className={cn(
              "w-7 h-7 flex items-center justify-center rounded text-text-muted/40 hover:text-text-primary hover:bg-[var(--material-control)] transition-colors",
              food.expanded && "text-brand-primary"
            )}
            aria-label="Toggle macros"
          >
            {food.expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>
          <button
            type="button"
            onClick={onDuplicate}
            title="Duplicar alimento"
            className="w-7 h-7 flex items-center justify-center rounded text-text-muted/40 hover:text-text-primary hover:bg-[var(--material-control)] transition-colors"
          >
            <Copy size={11} />
          </button>
          <button
            type="button"
            onClick={onDelete}
            title="Remover"
            className="w-7 h-7 flex items-center justify-center rounded text-text-muted/40 hover:text-danger transition-colors"
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>

      {/* Atalhos de porção quando focado no input de qty */}
      {showQuick && isLibrarySourced && (
        <div className="px-3 pb-2 flex items-center gap-1.5 flex-wrap">
          <span className="text-[9px] uppercase tracking-widest text-text-muted/70">Porções rápidas:</span>
          {QUICK_PORTIONS.map((p) => (
            <button
              key={p}
              type="button"
              onMouseDown={(e) => { e.preventDefault(); updateWeight(p); }}
              className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--color-bg2)] border border-[var(--color-border)] text-text-muted hover:text-text-primary hover:border-[var(--color-border-mid)] transition-colors"
            >
              {p}g
            </button>
          ))}
        </div>
      )}

      {food.expanded && (
        <div className="px-3 pb-3">
          {isLibrarySourced && (
            <p className="text-[10px] text-text-muted/70 mb-2 italic">
              Auto-cálculo ativo — alterar peso recalcula macros proporcionalmente.
              Pra editar manualmente, ajuste os valores abaixo (vai desabilitar o auto-cálculo).
            </p>
          )}
          <FoodMacroPanel
            food={food}
            onChange={(updated) => {
              // Se o doctor edita os macros manualmente, removemos o auto-cálculo
              // (zera baseWeight pra não recalcular ao mudar weight depois).
              const isManualEdit =
                updated.protein !== food.protein ||
                updated.fat !== food.fat ||
                updated.carbs !== food.carbs ||
                updated.calories !== food.calories;
              if (isManualEdit && isLibrarySourced) {
                onChange({ ...updated, baseWeight: "" });
              } else {
                onChange(updated);
              }
            }}
          />
        </div>
      )}
    </div>
  );
}
