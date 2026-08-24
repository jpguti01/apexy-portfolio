// src/components/doctor/prescription-builder/nutrition/food-library-modal.tsx
"use client";

import { useState, useMemo } from "react";
import { BookOpen, Search, X } from "lucide-react";
import { useLibrary, filterItems } from "@/lib/prescription-builder/library-provider";
import type { Tables } from "@/types/database";
import { cn } from "@/lib/utils";
import { formatPortionRef } from "@/lib/food-library/format-portion";

type LibraryFood = Tables<"food_library">;

export interface PickedFood {
  food: LibraryFood;
  qty: number;
}

interface Props {
  open: boolean;
  onClose: () => void;
  onPickMany: (picks: PickedFood[]) => void;
}

export function FoodLibraryModal({ open, onClose, onPickMany }: Props) {
  const { foods } = useLibrary();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("");
  const [selected, setSelected] = useState<Map<string, number>>(new Map());

  const filtered = useMemo(() => {
    let list = foods;
    if (category) list = list.filter((f) => f.category === category);
    if (search.trim()) list = filterItems(list, search, 100);
    return list;
  }, [foods, search, category]);

  const categories = useMemo(() => {
    return Array.from(new Set(foods.map((f) => f.category).filter(Boolean))) as string[];
  }, [foods]);

  function toggle(food: LibraryFood) {
    setSelected((prev) => {
      const next = new Map(prev);
      if (next.has(food.id)) next.delete(food.id);
      else next.set(food.id, Number(food.ref_qty ?? 1));
      return next;
    });
  }

  function setQty(foodId: string, qty: number) {
    setSelected((prev) => {
      const next = new Map(prev);
      if (next.has(foodId)) next.set(foodId, qty);
      return next;
    });
  }

  function commit() {
    const picks: PickedFood[] = [];
    for (const [foodId, qty] of selected.entries()) {
      const food = foods.find((f) => f.id === foodId);
      if (food) picks.push({ food, qty });
    }
    onPickMany(picks);
    setSelected(new Map());
    onClose();
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center md:p-4" onClick={onClose}>
      <div
        className="bg-surface w-full md:max-w-2xl max-h-screen md:max-h-[80vh] flex flex-col md:rounded-card md:border md:border-[var(--color-border)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 border-b border-[var(--color-border)] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen size={14} className="text-brand-primary" />
            <p className="text-sm font-semibold text-text-primary">Biblioteca de alimentos</p>
          </div>
          <button onClick={onClose} aria-label="Fechar" className="text-text-muted hover:text-text-primary">
            <X size={16} />
          </button>
        </div>

        <div className="p-4 border-b border-[var(--color-border)] space-y-2">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar alimento..."
              className="w-full bg-background border border-[var(--color-border)] rounded-input pl-8 pr-3 py-2 text-sm text-text-primary focus:outline-none focus:border-white/20"
            />
          </div>
          <div className="flex gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setCategory("")}
              className={cn(
                "text-[11px] px-2.5 py-1 rounded-badge border",
                !category ? "bg-brand-primary-soft-10 text-brand-primary border-brand-primary-soft-30" : "text-text-muted border-[var(--color-border)]"
              )}
            >
              Todas
            </button>
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={cn(
                  "text-[11px] px-2.5 py-1 rounded-badge border",
                  category === c ? "bg-brand-primary-soft-10 text-brand-primary border-brand-primary-soft-30" : "text-text-muted border-[var(--color-border)]"
                )}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[var(--color-hairline)]">
          {filtered.map((f) => {
            const isSelected = selected.has(f.id);
            return (
              <div key={f.id} className={cn("px-4 py-3 flex items-center gap-3", isSelected && "bg-brand-primary-soft-5")}>
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => toggle(f)}
                  className="w-4 h-4 accent-brand-primary"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-text-primary">{f.name}</p>
                  <p className="text-[11px] text-text-muted mt-0.5">
                    {f.category ? `${f.category} · ` : ""}
                    {formatPortionRef(f)}
                    {f.calories != null && ` · ${Number(f.calories).toFixed(0)} kcal`}
                  </p>
                </div>
                {isSelected && (
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={selected.get(f.id) ?? 1}
                    onChange={(e) => setQty(f.id, Number(e.target.value))}
                    className="num-no-spin w-20 bg-background border border-[var(--color-border)] rounded px-2 py-1 text-xs text-text-primary text-right focus:outline-none"
                  />
                )}
              </div>
            );
          })}
        </div>

        <div className="p-4 border-t border-[var(--color-border)] flex items-center justify-between">
          <p className="text-xs text-text-muted">
            {selected.size === 0 ? "Selecione um ou mais alimentos" : `${selected.size} selecionado${selected.size > 1 ? "s" : ""}`}
          </p>
          <button
            type="button"
            disabled={selected.size === 0}
            onClick={commit}
            className="text-xs font-medium bg-brand-primary text-on-primary rounded-input px-4 py-2 disabled:opacity-40"
          >
            Adicionar todos
          </button>
        </div>
      </div>
    </div>
  );
}
