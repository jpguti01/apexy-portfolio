"use client";

import { useMemo, useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/types/database";
import {
  ACTIVITY_FACTORS,
  GOAL_ADJUSTMENTS,
  GOAL_LABELS,
  calcBMR,
  calcMacros,
  type Formula,
  type Sex,
} from "@/lib/nutrition/energy";

type Calc = Tables<"energy_calculations">;

interface Props {
  patientId: string;
  doctorId: string;
  patientAge: number | null;
  initialWeight: number | null;
  initialCalcs: Calc[];
}

export function EnergySection({
  patientId,
  doctorId,
  patientAge,
  initialWeight,
  initialCalcs,
}: Props) {
  const [calcs, setCalcs] = useState(initialCalcs);
  const [isPending, startTransition] = useTransition();

  const [formula, setFormula] = useState<Formula>("mifflin");
  const [sex, setSex] = useState<Sex>("male");
  const [age, setAge] = useState(patientAge ?? 30);
  const [weight, setWeight] = useState(initialWeight ?? 70);
  const [height, setHeight] = useState(170);
  const [bodyFat, setBodyFat] = useState<number | null>(null);
  const [factor, setFactor] = useState(1.55);
  const [goal, setGoal] = useState("emagrecimento");
  const [proteinPerKg, setProteinPerKg] = useState(1.8);
  const [fatPct, setFatPct] = useState(25);
  const [notes, setNotes] = useState("");

  const bmr = useMemo(
    () =>
      calcBMR({
        formula,
        sex,
        age: Number(age),
        weightKg: Number(weight),
        heightCm: Number(height),
        bodyFatPct: bodyFat,
      }),
    [formula, sex, age, weight, height, bodyFat]
  );

  const tee = bmr * factor;
  const adjustment = GOAL_ADJUSTMENTS[goal] ?? 0;
  const target = tee + adjustment;
  const macros = calcMacros({
    targetKcal: target,
    weightKg: Number(weight),
    proteinGPerKg: proteinPerKg,
    fatPct,
  });
  const carbsPct = 100 - fatPct - ((macros.proteinKcal / target) * 100 || 0);

  async function save() {
    const supabase = createClient();
    startTransition(async () => {
      const { data } = await supabase
        .from("energy_calculations")
        .insert({
          patient_id: patientId,
          doctor_id: doctorId || null,
          formula,
          sex,
          age: Number(age),
          weight_kg: Number(weight),
          height_cm: Number(height),
          activity_factor: factor,
          bmr_kcal: Math.round(bmr),
          tee_kcal: Math.round(tee),
          goal,
          adjustment_kcal: adjustment,
          target_kcal: Math.round(target),
          protein_g_per_kg: proteinPerKg,
          fat_pct: fatPct,
          carbs_pct: Math.max(0, Math.round(carbsPct)),
          notes: notes || null,
        })
        .select()
        .single();
      if (data) {
        setCalcs((prev) => [data, ...prev]);
        setNotes("");
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Inputs */}
        <div className="bg-surface rounded-card border border-[var(--color-border)] p-5">
          <h3 className="text-sm font-semibold text-text-primary mb-4">
            Parâmetros do cálculo
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Fórmula">
              <select
                value={formula}
                onChange={(e) => setFormula(e.target.value as Formula)}
                className="inp"
              >
                <option value="mifflin">Mifflin-St Jeor</option>
                <option value="harris">Harris-Benedict</option>
                <option value="katch">Katch-McArdle (LM)</option>
              </select>
            </Field>
            <Field label="Sexo">
              <select
                value={sex}
                onChange={(e) => setSex(e.target.value as Sex)}
                className="inp"
              >
                <option value="male">Masculino</option>
                <option value="female">Feminino</option>
              </select>
            </Field>
            <Field label="Idade">
              <input
                type="number"
                value={age}
                onChange={(e) => setAge(Number(e.target.value))}
                className="inp"
              />
            </Field>
            <Field label="Peso (kg)">
              <input
                type="number"
                step="0.1"
                value={weight}
                onChange={(e) => setWeight(Number(e.target.value))}
                className="inp"
              />
            </Field>
            <Field label="Altura (cm)">
              <input
                type="number"
                step="0.1"
                value={height}
                onChange={(e) => setHeight(Number(e.target.value))}
                className="inp"
              />
            </Field>
            {formula === "katch" && (
              <Field label="% Gordura">
                <input
                  type="number"
                  step="0.1"
                  value={bodyFat ?? ""}
                  onChange={(e) =>
                    setBodyFat(e.target.value === "" ? null : Number(e.target.value))
                  }
                  className="inp"
                />
              </Field>
            )}
            <Field label="Fator de atividade">
              <select
                value={factor}
                onChange={(e) => setFactor(Number(e.target.value))}
                className="inp col-span-2"
              >
                {ACTIVITY_FACTORS.map((a) => (
                  <option key={a.value} value={a.value}>
                    ×{a.value} — {a.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Objetivo">
              <select
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                className="inp"
              >
                {Object.entries(GOAL_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Prot (g/kg)">
              <input
                type="number"
                step="0.1"
                value={proteinPerKg}
                onChange={(e) => setProteinPerKg(Number(e.target.value))}
                className="inp"
              />
            </Field>
            <Field label="Lipídeos (%)">
              <input
                type="number"
                step="1"
                value={fatPct}
                onChange={(e) => setFatPct(Number(e.target.value))}
                className="inp"
              />
            </Field>
          </div>

          <div className="mt-4">
            <label className="text-[10px] uppercase tracking-widest text-text-muted block mb-1">
              Observações
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="w-full bg-background border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-white/20 resize-none"
            />
          </div>

          <button
            onClick={save}
            disabled={isPending}
            className="w-full mt-4 text-xs font-medium bg-brand-primary text-on-primary rounded-input py-2 disabled:opacity-60"
          >
            {isPending ? "Salvando..." : "Salvar cálculo"}
          </button>
        </div>

        {/* Results */}
        <div className="bg-surface rounded-card border border-[var(--color-border)] p-5">
          <h3 className="text-sm font-semibold text-text-primary mb-4">
            Resultado
          </h3>
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <Big label="TMB" value={Math.round(bmr)} unit="kcal" />
              <Big label="GET" value={Math.round(tee)} unit="kcal" />
              <Big
                label="META"
                value={Math.round(target)}
                unit="kcal"
                highlight
                hint={`${adjustment >= 0 ? "+" : ""}${adjustment} kcal`}
              />
            </div>

            <div className="border-t border-[var(--color-hairline)] pt-4">
              <p className="text-[10px] uppercase tracking-widest text-text-muted mb-3">
                Distribuição de macros
              </p>
              <MacroBar
                label="Proteína"
                grams={macros.proteinG}
                kcal={macros.proteinKcal}
                pct={(macros.proteinKcal / target) * 100 || 0}
                color="var(--color-primary)"
              />
              <MacroBar
                label="Lipídeos"
                grams={macros.fatG}
                kcal={macros.fatKcal}
                pct={fatPct}
                color="#F59E0B"
              />
              <MacroBar
                label="Carboidratos"
                grams={macros.carbsG}
                kcal={macros.carbsKcal}
                pct={Math.max(0, 100 - fatPct - (macros.proteinKcal / target) * 100)}
                color="#9cc84a"
              />
            </div>

            <div className="border-t border-[var(--color-hairline)] pt-3 space-y-1">
              <Mini label="Proteína" value={`${macros.proteinG.toFixed(0)} g (${proteinPerKg} g/kg)`} />
              <Mini label="Lipídeos" value={`${macros.fatG.toFixed(0)} g`} />
              <Mini label="Carboidratos" value={`${macros.carbsG.toFixed(0)} g`} />
              <Mini
                label="Densidade"
                value={`${(target / 1000).toFixed(1)} kcal/dia`}
              />
            </div>
          </div>
        </div>
      </div>

      {/* History */}
      {calcs.length > 0 && (
        <div className="bg-surface rounded-card border border-[var(--color-border)] p-5">
          <h3 className="text-sm font-semibold text-text-primary mb-4">
            Histórico ({calcs.length})
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-text-muted border-b border-[var(--color-border)]">
                  <th className="text-left py-2 font-normal text-[10px] uppercase tracking-widest">Data</th>
                  <th className="text-left py-2 font-normal text-[10px] uppercase tracking-widest">Fórmula</th>
                  <th className="text-left py-2 font-normal text-[10px] uppercase tracking-widest">Objetivo</th>
                  <th className="text-right py-2 font-normal text-[10px] uppercase tracking-widest">TMB</th>
                  <th className="text-right py-2 font-normal text-[10px] uppercase tracking-widest">GET</th>
                  <th className="text-right py-2 font-normal text-[10px] uppercase tracking-widest">Meta</th>
                </tr>
              </thead>
              <tbody>
                {calcs.map((c) => (
                  <tr key={c.id} className="border-b border-white/[0.03] last:border-0">
                    <td className="py-2 text-text-muted">
                      {new Date(c.calculated_at).toLocaleDateString("pt-BR")}
                    </td>
                    <td className="py-2 text-text-primary capitalize">{c.formula}</td>
                    <td className="py-2 text-text-primary">
                      {GOAL_LABELS[c.goal ?? ""] ?? "—"}
                    </td>
                    <td className="py-2 text-right text-text-primary">{c.bmr_kcal}</td>
                    <td className="py-2 text-right text-text-primary">{c.tee_kcal}</td>
                    <td className="py-2 text-right font-semibold text-brand-primary">
                      {c.target_kcal}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-[10px] uppercase tracking-widest text-text-muted block mb-1">
        {label}
      </span>
      {children}
    </label>
  );
}

function Big({
  label,
  value,
  unit,
  highlight,
  hint,
}: {
  label: string;
  value: number;
  unit: string;
  highlight?: boolean;
  hint?: string;
}) {
  return (
    <div
      className={`rounded-input p-3 text-center ${
        highlight ? "bg-brand-primary text-on-primary" : "bg-background"
      }`}
    >
      <p className={`text-[10px] uppercase tracking-widest ${highlight ? "text-white/80" : "text-text-muted"}`}>
        {label}
      </p>
      <p className={`text-xl font-bold mt-1 ${highlight ? "text-white" : "text-text-primary"}`}>
        {value}
      </p>
      <p className={`text-[10px] ${highlight ? "text-white/70" : "text-text-muted"}`}>
        {hint ?? unit}
      </p>
    </div>
  );
}

function MacroBar({
  label,
  grams,
  kcal,
  pct,
  color,
}: {
  label: string;
  grams: number;
  kcal: number;
  pct: number;
  color: string;
}) {
  return (
    <div className="mb-2 last:mb-0">
      <div className="flex justify-between text-xs mb-1">
        <span className="text-text-muted">{label}</span>
        <span className="text-text-primary">
          {grams.toFixed(0)}g · {kcal.toFixed(0)} kcal · {pct.toFixed(0)}%
        </span>
      </div>
      <div className="h-1.5 bg-[var(--material-control)] rounded-full overflow-hidden">
        <div
          className="h-full transition-all"
          style={{ width: `${Math.min(100, Math.max(0, pct))}%`, background: color }}
        />
      </div>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-xs">
      <span className="text-text-muted">{label}</span>
      <span className="text-text-primary font-medium">{value}</span>
    </div>
  );
}
