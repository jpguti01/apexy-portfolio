"use client";

import { useState } from "react";
import { Lock } from "lucide-react";
import type { Tables } from "@/types/database";
import { FoodDetailModal } from "./food-detail-modal";
import { formatPortionRef } from "@/lib/food-library/format-portion";

type Food = Tables<"food_library">;

const MACRO_COLORS = {
  protein: "212 245 106",
  carbs: "245 158 11",
  fat: "236 72 153",
} as const;

interface Props {
  food: Food;
  hasPro: boolean;
}

export function BrandPageProductCard({ food, hasPro }: Props) {
  const [open, setOpen] = useState(false);
  const isPro = food.required_tier === "pro" || food.required_tier === "master";
  const lockedForFree = isPro && !hasPro;

  const protein = Number(food.protein_g) || 0;
  const fat = Number(food.fat_g) || 0;
  const carbs = Number(food.carbs_g) || 0;
  const totalKcal = protein * 4 + fat * 9 + carbs * 4;
  const pPct = totalKcal > 0 ? (protein * 4 / totalKcal) * 100 : 0;
  const fPct = totalKcal > 0 ? (fat * 9 / totalKcal) * 100 : 0;
  const cPct = totalKcal > 0 ? (carbs * 4 / totalKcal) * 100 : 0;

  return (
    <>
      <button
        onClick={() => !lockedForFree && setOpen(true)}
        disabled={lockedForFree}
        className={`group relative bg-surface rounded-card border border-[var(--color-border)] p-4 text-left transition-colors overflow-hidden ${
          lockedForFree
            ? "opacity-60 cursor-not-allowed"
            : "hover:border-[var(--color-border-mid)] cursor-pointer"
        }`}
      >
        {/* Imagem */}
        {food.image_url ? (
          <div className="-mt-1 -mx-1 mb-3 h-28 rounded-md overflow-hidden bg-background flex items-center justify-center">
            { }
            <img
              src={food.image_url}
              alt={food.name}
              loading="lazy"
              decoding="async"
              className="max-w-full max-h-full object-contain p-2"
            />
          </div>
        ) : (
          <div className="-mt-1 -mx-1 mb-3 h-28 rounded-md bg-background border border-[var(--color-border)] flex items-center justify-center text-text-muted/40 text-[10px] uppercase tracking-widest">
            Sem imagem
          </div>
        )}

        <p className="text-sm font-medium text-text-primary line-clamp-2 mb-1.5 leading-tight">
          {food.name}
        </p>
        <p className="text-[10px] text-text-muted mb-3">
          {food.category ?? "—"} · {formatPortionRef(food)}
        </p>

        {/* Macro bar */}
        {totalKcal > 0 && (
          <div className="flex h-2 rounded-full overflow-hidden bg-[var(--color-hairline)]/40 mb-2">
            {pPct > 0 && <div style={{ width: `${pPct}%`, background: `rgb(${MACRO_COLORS.protein})` }} />}
            {fPct > 0 && <div style={{ width: `${fPct}%`, background: `rgb(${MACRO_COLORS.fat})` }} />}
            {cPct > 0 && <div style={{ width: `${cPct}%`, background: `rgb(${MACRO_COLORS.carbs})` }} />}
          </div>
        )}

        {/* Macros numéricos */}
        <div className="grid grid-cols-4 gap-1 text-[10px] tabular-nums">
          <div className="text-center">
            <p className="font-bold" style={{ color: `rgb(${MACRO_COLORS.protein})` }}>
              {protein.toFixed(1)}
            </p>
            <p className="text-text-muted/60 uppercase tracking-wider text-[9px]">P</p>
          </div>
          <div className="text-center">
            <p className="font-bold" style={{ color: `rgb(${MACRO_COLORS.fat})` }}>
              {fat.toFixed(1)}
            </p>
            <p className="text-text-muted/60 uppercase tracking-wider text-[9px]">L</p>
          </div>
          <div className="text-center">
            <p className="font-bold" style={{ color: `rgb(${MACRO_COLORS.carbs})` }}>
              {carbs.toFixed(1)}
            </p>
            <p className="text-text-muted/60 uppercase tracking-wider text-[9px]">C</p>
          </div>
          <div className="text-center">
            <p className="font-bold text-text-primary">{Math.round(Number(food.calories))}</p>
            <p className="text-text-muted/60 uppercase tracking-wider text-[9px]">kcal</p>
          </div>
        </div>

        {lockedForFree && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/40 backdrop-blur-[1px]">
            <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-[#EAB308] bg-[#EAB308]/10 border border-[#EAB308]/40 rounded px-2 py-1">
              <Lock size={10} />
              Pro
            </span>
          </div>
        )}
      </button>

      <FoodDetailModal food={open ? food : null} onClose={() => setOpen(false)} />
    </>
  );
}
