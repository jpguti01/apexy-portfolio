// src/components/doctor/prescription-builder/nutrition/food-macro-panel.tsx
"use client";

import type { Food } from "./types";

interface Props {
  food: Food;
  onChange: (f: Food) => void;
}

const FIELDS = [
  { key: "protein", label: "Prot (g)" },
  { key: "fat", label: "Lip (g)" },
  { key: "carbs", label: "Carb (g)" },
  { key: "calories", label: "Cal (kcal)" },
] as const;

export function FoodMacroPanel({ food, onChange }: Props) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 px-3 py-2 bg-[var(--material-card)] rounded">
      {FIELDS.map((m) => (
        <div key={m.key}>
          <label className="text-[9px] uppercase tracking-wider text-text-muted block mb-0.5">{m.label}</label>
          <input
            type="number"
            min="0"
            step="0.1"
            value={food[m.key]}
            onChange={(e) => onChange({ ...food, [m.key]: e.target.value })}
            className="num-no-spin w-full bg-background border border-[var(--color-border)] rounded px-2 py-1 text-xs text-text-primary text-right focus:outline-none focus:border-white/20"
          />
        </div>
      ))}
    </div>
  );
}
