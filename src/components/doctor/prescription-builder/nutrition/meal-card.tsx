// src/components/doctor/prescription-builder/nutrition/meal-card.tsx
"use client";

import { useRef, useState } from "react";
import { ChevronDown, ChevronUp, Copy, Star, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { MEAL_TYPES } from "./catalogs";
import { FoodSearchInput } from "./food-search-input";
import { FoodLibraryModal, type PickedFood } from "./food-library-modal";
import { FoodRow } from "./food-row";
import { newFood, mapLibraryUnit, uid, type Food } from "./types";
import { MealAnalysis } from "./meal-analysis";
import type { Tables } from "@/types/database";

type LibraryFood = Tables<"food_library">;

export interface Meal {
  _id: string;
  type: string;
  time: string;
  foods: Food[];
  obs: string;
  showAnalysis: boolean;
  showObservations: boolean;
}

interface Props {
  meal: Meal;
  onChange: (m: Meal) => void;
  onRemove: () => void;
  onDuplicate: () => void;
  onSaveAsTemplate: () => void;
  canRemove: boolean;
  /** Top N nomes de alimentos usados pelo doctor — usado pra "Usados recentemente". */
  recentFoodNames?: string[];
}

export function MealCard({ meal, onChange, onRemove, onDuplicate, onSaveAsTemplate, canRemove, recentFoodNames }: Props) {
  const set = <K extends keyof Meal>(k: K, v: Meal[K]) => onChange({ ...meal, [k]: v });
  const [libOpen, setLibOpen] = useState(false);
  const focusNextQtyRef = useRef<HTMLInputElement | null>(null);

  function pickLibrary(lib: LibraryFood) {
    const refW = lib.ref_weight_g != null ? String(lib.ref_weight_g) : "";
    const f = newFood({
      name: lib.name,
      qty: lib.ref_qty != null ? String(lib.ref_qty) : "1",
      unit: mapLibraryUnit(lib.unit),
      weight: refW,
      protein: lib.protein_g != null ? String(lib.protein_g) : "",
      fat: lib.fat_g != null ? String(lib.fat_g) : "",
      carbs: lib.carbs_g != null ? String(lib.carbs_g) : "",
      calories: lib.calories != null ? String(lib.calories) : "",
      // Snapshot pra auto-recálculo via recalcFromWeight quando weight muda
      baseWeight: refW,
      baseProtein: lib.protein_g != null ? String(lib.protein_g) : "",
      baseFat: lib.fat_g != null ? String(lib.fat_g) : "",
      baseCarbs: lib.carbs_g != null ? String(lib.carbs_g) : "",
      baseCalories: lib.calories != null ? String(lib.calories) : "",
      baseFiber: lib.fiber_g != null ? String(lib.fiber_g) : "",
      baseSodium: lib.sodium_mg != null ? String(lib.sodium_mg) : "",
      // Display extras
      imageUrl: lib.image_url ?? null,
      brand: lib.brand ?? null,
      category: lib.category ?? null,
      sourcedFromLibrary: true,
      expanded: false,
    });
    onChange({ ...meal, foods: [...meal.foods, f] });
    setTimeout(() => focusNextQtyRef.current?.focus(), 50);
  }

  function pickFree(name: string) {
    const f = newFood({ name, sourcedFromLibrary: false, expanded: true });
    onChange({ ...meal, foods: [...meal.foods, f] });
  }

  function pickMany(picks: PickedFood[]) {
    const newFoods = picks.map((p) => {
      const refW = p.food.ref_weight_g != null ? String(p.food.ref_weight_g) : "";
      return newFood({
        name: p.food.name,
        qty: String(p.qty),
        unit: mapLibraryUnit(p.food.unit),
        weight: refW,
        protein: p.food.protein_g != null ? String(p.food.protein_g) : "",
        fat: p.food.fat_g != null ? String(p.food.fat_g) : "",
        carbs: p.food.carbs_g != null ? String(p.food.carbs_g) : "",
        calories: p.food.calories != null ? String(p.food.calories) : "",
        baseWeight: refW,
        baseProtein: p.food.protein_g != null ? String(p.food.protein_g) : "",
        baseFat: p.food.fat_g != null ? String(p.food.fat_g) : "",
        baseCarbs: p.food.carbs_g != null ? String(p.food.carbs_g) : "",
        baseCalories: p.food.calories != null ? String(p.food.calories) : "",
        baseFiber: p.food.fiber_g != null ? String(p.food.fiber_g) : "",
        baseSodium: p.food.sodium_mg != null ? String(p.food.sodium_mg) : "",
        imageUrl: p.food.image_url ?? null,
        brand: p.food.brand ?? null,
        category: p.food.category ?? null,
        sourcedFromLibrary: true,
        expanded: false,
      });
    });
    onChange({ ...meal, foods: [...meal.foods, ...newFoods] });
  }

  function updateFood(i: number, f: Food) {
    set("foods", meal.foods.map((x, idx) => (idx === i ? f : x)));
  }

  function removeFood(i: number) {
    set("foods", meal.foods.filter((_, idx) => idx !== i));
  }

  function duplicateFood(i: number) {
    const original = meal.foods[i];
    const dup: Food = { ...original, _id: uid() };
    set("foods", [...meal.foods.slice(0, i + 1), dup, ...meal.foods.slice(i + 1)]);
  }

  const hasFoods = meal.foods.length > 0;

  return (
    <div className="bg-surface rounded-card border border-[var(--color-border)] overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 px-4 py-3 border-b border-[var(--color-border)] bg-[var(--material-card)]">
        <select
          value={meal.type}
          onChange={(e) => set("type", e.target.value)}
          className="bg-background border border-[var(--color-border)] rounded px-2 py-1.5 text-sm font-medium text-text-primary focus:outline-none"
        >
          {MEAL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <input
          type="time"
          value={meal.time}
          onChange={(e) => set("time", e.target.value)}
          className="bg-background border border-[var(--color-border)] rounded px-2 py-1.5 text-sm text-text-primary focus:outline-none w-24"
        />
        <div className="flex-1" />
        {canRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="text-xs text-text-muted hover:text-danger transition-colors"
            aria-label="Remover refeição"
          >
            <Trash2 size={13} />
          </button>
        )}
      </div>

      <div className="px-4 py-3 border-b border-[var(--color-hairline)]">
        <FoodSearchInput
          onPickLibrary={pickLibrary}
          onPickFree={pickFree}
          onOpenLibrary={() => setLibOpen(true)}
          recentFoodNames={recentFoodNames}
        />
      </div>

      {hasFoods && (
        <div>
          {meal.foods.map((f, i) => (
            <FoodRow
              key={f._id}
              food={f}
              onChange={(updated) => updateFood(i, updated)}
              onDelete={() => removeFood(i)}
              onDuplicate={() => duplicateFood(i)}
              qtyRefCallback={i === meal.foods.length - 1 ? (el) => { focusNextQtyRef.current = el; } : undefined}
            />
          ))}
        </div>
      )}

      <div className="px-4 py-2.5 border-t border-[var(--color-hairline)] flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onDuplicate}
          className="text-[11px] text-text-muted hover:text-text-primary flex items-center gap-1 px-2 py-1 rounded border border-[var(--color-border)] hover:border-[var(--color-border-mid)]"
        >
          <Copy size={11} /> Duplicar
        </button>
        <button
          type="button"
          onClick={onSaveAsTemplate}
          disabled={!hasFoods}
          className="text-[11px] text-text-muted hover:text-text-primary flex items-center gap-1 px-2 py-1 rounded border border-[var(--color-border)] hover:border-[var(--color-border-mid)] disabled:opacity-40"
        >
          <Star size={11} /> Salvar template
        </button>
        <button
          type="button"
          onClick={() => set("showAnalysis", !meal.showAnalysis)}
          disabled={!hasFoods}
          className={cn(
            "text-[11px] flex items-center gap-1 px-2 py-1 rounded border disabled:opacity-40",
            meal.showAnalysis
              ? "bg-brand-primary-soft-10 text-brand-primary border-brand-primary-soft-20"
              : "text-text-muted hover:text-text-primary border-[var(--color-border)] hover:border-[var(--color-border-mid)]"
          )}
        >
          {meal.showAnalysis ? <ChevronUp size={11} /> : <ChevronDown size={11} />} Análise
        </button>
        <button
          type="button"
          onClick={() => set("showObservations", !meal.showObservations)}
          className={cn(
            "text-[11px] flex items-center gap-1 px-2 py-1 rounded border",
            meal.showObservations
              ? "bg-brand-primary-soft-10 text-brand-primary border-brand-primary-soft-20"
              : "text-text-muted hover:text-text-primary border-[var(--color-border)] hover:border-[var(--color-border-mid)]"
          )}
        >
          {meal.showObservations ? <ChevronUp size={11} /> : <ChevronDown size={11} />} Observações
        </button>
      </div>

      {meal.showAnalysis && hasFoods && (
        <div className="px-4 pb-4">
          <MealAnalysis foods={meal.foods} />
        </div>
      )}

      {meal.showObservations && (
        <div className="px-4 pb-3">
          <textarea
            value={meal.obs}
            onChange={(e) => set("obs", e.target.value)}
            placeholder="Orientações sobre preparo, substituições, dicas…"
            rows={2}
            className="w-full bg-background border border-[var(--color-border)] rounded px-3 py-2 text-xs text-text-primary focus:outline-none resize-none placeholder-text-muted/50"
          />
        </div>
      )}

      <FoodLibraryModal open={libOpen} onClose={() => setLibOpen(false)} onPickMany={pickMany} />
    </div>
  );
}
