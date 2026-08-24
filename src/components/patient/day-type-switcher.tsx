"use client";

import { useState } from "react";

export type DayType = "normal" | "treino" | "muay_thai";

export type DayTargets = {
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
};

interface Props {
  targets: Record<DayType, DayTargets> | null;
}

const LABELS: Record<DayType, string> = {
  normal: "Dia Normal",
  treino: "Dia de Treino",
  muay_thai: "Muay Thai",
};

export function DayTypeSwitcher({ targets }: Props) {
  const [active, setActive] = useState<DayType>("normal");

  if (!targets) return null;

  const t = targets[active];

  return (
    <div className="bg-surface rounded-card border border-[var(--color-border)] p-4 space-y-4">
      <div className="flex gap-2 flex-wrap">
        {(Object.keys(LABELS) as DayType[]).map((dt) => (
          <button
            key={dt}
            onClick={() => setActive(dt)}
            className={`text-xs font-semibold px-3 py-1.5 rounded-badge border transition-all ${
              active === dt
                ? "bg-brand-primary text-on-primary border-brand-primary"
                : "border-[var(--color-border)] text-text-muted hover:border-[var(--color-border-mid)]"
            }`}
          >
            {LABELS[dt]}
          </button>
        ))}
      </div>

      <div>
        <p className="text-4xl font-bold text-brand-primary leading-none">
          {t.kcal.toLocaleString("pt-BR")}
        </p>
        <p className="text-xs text-text-muted mt-1">kcal · {LABELS[active]}</p>
      </div>

      <div className="space-y-3">
        {[
          { label: "Proteína", value: t.protein_g, max: 250, color: "var(--color-primary)" },
          { label: "Carboidratos", value: t.carbs_g, max: 350, color: "#9cc84a" },
          { label: "Gordura", value: t.fat_g, max: 120, color: "#F59E0B" },
        ].map(({ label, value, max, color }) => (
          <div key={label}>
            <div className="flex justify-between mb-1.5">
              <span className="text-xs font-semibold text-text-primary">{label}</span>
              <span className="text-xs text-text-muted">{value}g</span>
            </div>
            <div className="h-1.5 bg-[var(--material-active)] rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.min((value / max) * 100, 100)}%`, background: color }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
