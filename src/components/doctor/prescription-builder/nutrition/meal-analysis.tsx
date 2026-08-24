// src/components/doctor/prescription-builder/nutrition/meal-analysis.tsx
"use client";

import { useAccentRgb } from "@/hooks/use-accent-rgb";
import type { Food } from "./types";

const toNum = (s: string) => { const v = parseFloat(s); return isNaN(v) ? 0 : v; };

export function computeMacros(foods: Food[]) {
  return {
    protein: foods.reduce((s, f) => s + toNum(f.protein), 0),
    fat: foods.reduce((s, f) => s + toNum(f.fat), 0),
    carbs: foods.reduce((s, f) => s + toNum(f.carbs), 0),
    calories: foods.reduce((s, f) => s + toNum(f.calories), 0),
    weight: foods.reduce((s, f) => s + toNum(f.weight), 0),
  };
}

function densityLabel(d: number) {
  if (d < 0.6) return { label: "Muito baixa", range: "< 0.6 Kcal/g", color: "#22D3EE" };
  if (d < 1.5) return { label: "Baixa", range: "0.6 a 1.5 Kcal/g", color: "#22C55E" };
  if (d < 4)   return { label: "Moderada", range: "1.5 a 4 Kcal/g", color: "#F59E0B" };
  return { label: "Alta", range: "> 4 Kcal/g", color: "#EF4444" };
}

function MacroDonut({ protein, fat, carbs }: { protein: number; fat: number; carbs: number }) {
  const accentRgb = useAccentRgb();
  const pCal = protein * 4, fCal = fat * 9, cCal = carbs * 4;
  const total = pCal + fCal + cCal;
  if (total === 0) {
    return <div className="w-[72px] h-[72px] rounded-full bg-[var(--material-control)] flex items-center justify-center text-[10px] text-text-muted">—</div>;
  }
  const p = (pCal / total) * 100;
  const f = (fCal / total) * 100;
  return (
    <div className="relative w-[72px] h-[72px] flex-shrink-0">
      <div
        className="w-full h-full rounded-full"
        style={{ background: `conic-gradient(rgb(${accentRgb}) 0% ${p.toFixed(2)}%, #F59E0B ${p.toFixed(2)}% ${(p + f).toFixed(2)}%, #3B82F6 ${(p + f).toFixed(2)}% 100%)` }}
      />
      <div className="absolute inset-[23%] rounded-full bg-[var(--color-bg2)]" />
    </div>
  );
}

function DensityBar({ calories, weight }: { calories: number; weight: number }) {
  if (weight === 0) return <p className="text-[11px] text-text-muted italic">Informe o peso para calcular.</p>;
  const d = calories / weight;
  const { label, range, color } = densityLabel(d);
  const pct = Math.min((d / 3) * 100, 100);
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-text-muted">Densidade calórica</span>
        <span className="text-[11px] font-semibold" style={{ color }}>{d.toFixed(2)} Kcal/g</span>
      </div>
      <div className="h-1.5 bg-[var(--material-active)] rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: color }} />
      </div>
      <p className="text-[10px] text-text-muted">{label} — {range}</p>
    </div>
  );
}

export function MealAnalysis({ foods }: { foods: Food[] }) {
  const accentRgb = useAccentRgb();
  const accentColor = `rgb(${accentRgb})`;
  const m = computeMacros(foods);
  const vetTotal = m.protein * 4 + m.fat * 9 + m.carbs * 4;
  const pPct = vetTotal > 0 ? ((m.protein * 4 / vetTotal) * 100).toFixed(1) : "0.0";
  const fPct = vetTotal > 0 ? ((m.fat * 9 / vetTotal) * 100).toFixed(1) : "0.0";
  const cPct = vetTotal > 0 ? ((m.carbs * 4 / vetTotal) * 100).toFixed(1) : "0.0";

  return (
    <div className="bg-[var(--material-card)] rounded-lg border border-[var(--color-hairline)] p-4 space-y-4">
      <p className="text-[10px] font-semibold text-text-muted uppercase tracking-widest">Análise de nutrientes</p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div>
          <p className="text-xs font-medium text-text-primary mb-2.5">Macronutrientes</p>
          <div className="space-y-2">
            {[
              { label: "Proteínas", value: m.protein, unit: "g", color: accentColor, pct: pPct },
              { label: "Lipídios", value: m.fat, unit: "g", color: "#F59E0B", pct: fPct },
              { label: "Carboidratos", value: m.carbs, unit: "g", color: "#3B82F6", pct: cPct },
              { label: "Calorias", value: m.calories, unit: "Kcal", color: "#94A3B8" },
              { label: "Peso total", value: m.weight, unit: "g", color: "#94A3B8" },
            ].map(({ label, value, unit, color, pct }) => (
              <div key={label} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full" style={{ background: color }} />
                  <span className="text-[11px] text-text-muted">{label}</span>
                </div>
                <span className="text-[11px] font-semibold text-text-primary">
                  {value.toFixed(1)}{unit}{pct !== undefined ? ` (${pct}%)` : ""}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-text-primary mb-2.5">Densidade calórica</p>
          <DensityBar calories={m.calories} weight={m.weight} />
        </div>

        <div>
          <p className="text-xs font-medium text-text-primary mb-2.5">Distribuição (% VET)</p>
          <div className="flex items-center gap-4">
            <MacroDonut protein={m.protein} fat={m.fat} carbs={m.carbs} />
            <div className="space-y-2 text-[11px]">
              <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-sm" style={{ background: accentColor }} /><span className="text-text-muted">Prot — {pPct}%</span></div>
              <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-sm bg-[#F59E0B]" /><span className="text-text-muted">Lip — {fPct}%</span></div>
              <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-sm bg-[#3B82F6]" /><span className="text-text-muted">Carb — {cPct}%</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
