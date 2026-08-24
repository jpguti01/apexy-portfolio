"use client";

import { useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/types/database";
import { calcBMI, bmiClassification } from "@/lib/nutrition/energy";

type BodyComp = Tables<"body_compositions">;

interface Props {
  patientId: string;
  doctorId: string;
  initialComps: BodyComp[];
}

const CIRC_FIELDS: Array<{ key: keyof BodyComp; label: string }> = [
  { key: "waist_cm", label: "Cintura (cm)" },
  { key: "hip_cm", label: "Quadril (cm)" },
  { key: "neck_cm", label: "Pescoço (cm)" },
  { key: "chest_cm", label: "Tórax (cm)" },
  { key: "arm_cm", label: "Braço (cm)" },
  { key: "forearm_cm", label: "Antebraço (cm)" },
  { key: "thigh_cm", label: "Coxa (cm)" },
  { key: "calf_cm", label: "Panturrilha (cm)" },
];

const SKINFOLD_FIELDS: Array<{ key: keyof BodyComp; label: string }> = [
  { key: "skinfold_triceps_mm", label: "Tricipital (mm)" },
  { key: "skinfold_biceps_mm", label: "Bicipital (mm)" },
  { key: "skinfold_subscapular_mm", label: "Subescapular (mm)" },
  { key: "skinfold_suprailiac_mm", label: "Supra-ilíaca (mm)" },
  { key: "skinfold_abdominal_mm", label: "Abdominal (mm)" },
  { key: "skinfold_thigh_mm", label: "Coxa (mm)" },
  { key: "skinfold_calf_mm", label: "Panturrilha (mm)" },
];

export function AntropometriaSection({ patientId, doctorId, initialComps }: Props) {
  const [comps, setComps] = useState(initialComps);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({
    weight_kg: "",
    height_cm: "",
    body_fat_pct: "",
    muscle_mass_kg: "",
    visceral_fat_level: "",
    method: "bioimpedância",
    notes: "",
  });
  const [isPending, startTransition] = useTransition();

  function setField(k: string, v: string) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  const numeric = (v: string) => (v === "" ? null : Number(v));

  const latest = comps[0];
  const bmi =
    latest?.weight_kg && latest?.height_cm
      ? calcBMI(latest.weight_kg, latest.height_cm)
      : null;
  const bmiClass = bmi ? bmiClassification(bmi) : null;
  const waistHipRatio =
    latest?.waist_cm && latest?.hip_cm
      ? (latest.waist_cm / latest.hip_cm).toFixed(2)
      : null;

  async function save() {
    const supabase = createClient();
    startTransition(async () => {
      if (!doctorId) return;

      const weight = numeric(form.weight_kg);
      const height = numeric(form.height_cm);

      const payload = {
        patient_id: patientId,
        recorded_by: doctorId,
        weight_kg: weight,
        height_cm: height,
        bmi: weight && height ? Number(calcBMI(weight, height).toFixed(2)) : null,
        body_fat_pct: numeric(form.body_fat_pct),
        muscle_mass_kg: numeric(form.muscle_mass_kg),
        visceral_fat_level:
          form.visceral_fat_level === "" ? null : parseInt(form.visceral_fat_level),
        method: form.method || null,
        notes: form.notes || null,
        ...Object.fromEntries(
          [...CIRC_FIELDS, ...SKINFOLD_FIELDS].map((f) => [
            f.key,
            numeric(form[f.key as string] ?? ""),
          ])
        ),
      };

      const { data } = await supabase
        .from("body_compositions")
        .insert(payload)
        .select()
        .single();
      if (data) {
        setComps((prev) => [data, ...prev]);
        setAdding(false);
        setForm({
          weight_kg: "",
          height_cm: "",
          body_fat_pct: "",
          muscle_mass_kg: "",
          visceral_fat_level: "",
          method: "bioimpedância",
          notes: "",
        });
      }
    });
  }

  return (
    <div className="space-y-4">
      {/* Latest summary */}
      {latest && (
        <div className="bg-surface rounded-card border border-[var(--color-border)] p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-text-primary">
              Última avaliação
            </h3>
            <span className="text-[10px] text-text-muted uppercase tracking-widest">
              {new Date(latest.recorded_at).toLocaleDateString("pt-BR")}
            </span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Metric label="Peso" value={latest.weight_kg} unit="kg" />
            <Metric label="Altura" value={latest.height_cm} unit="cm" />
            <Metric
              label="IMC"
              value={bmi ? bmi.toFixed(1) : null}
              hint={bmiClass?.label}
              hintColor={bmiClass?.color}
            />
            <Metric label="% Gordura" value={latest.body_fat_pct} unit="%" />
            <Metric label="Massa muscular" value={latest.muscle_mass_kg} unit="kg" />
            <Metric label="Gord. visceral" value={latest.visceral_fat_level} />
            <Metric label="Cintura" value={latest.waist_cm} unit="cm" />
            <Metric label="Quadril" value={latest.hip_cm} unit="cm" />
          </div>
          {waistHipRatio && (
            <div className="mt-4 pt-4 border-t border-[var(--color-hairline)] text-xs text-text-muted">
              Relação cintura/quadril: <strong className="text-text-primary">{waistHipRatio}</strong>
            </div>
          )}
        </div>
      )}

      {/* Add form */}
      <div className="bg-surface rounded-card border border-[var(--color-border)] p-5">
        {!adding ? (
          <button
            onClick={() => setAdding(true)}
            className="w-full text-sm text-brand-primary border border-brand-primary-soft-30 rounded-input py-2 hover:bg-brand-primary-soft-10 transition-colors"
          >
            + Nova avaliação antropométrica
          </button>
        ) : (
          <div className="space-y-5">
            <Group title="Medidas principais">
              <Grid>
                <Input label="Peso (kg)" value={form.weight_kg} onChange={(v) => setField("weight_kg", v)} step="0.1" />
                <Input label="Altura (cm)" value={form.height_cm} onChange={(v) => setField("height_cm", v)} step="0.1" />
                <Input label="% Gordura" value={form.body_fat_pct} onChange={(v) => setField("body_fat_pct", v)} step="0.1" />
                <Input label="Massa muscular (kg)" value={form.muscle_mass_kg} onChange={(v) => setField("muscle_mass_kg", v)} step="0.1" />
                <Input label="Gord. visceral" value={form.visceral_fat_level} onChange={(v) => setField("visceral_fat_level", v)} step="1" />
                <label className="block">
                  <span className="text-[10px] uppercase tracking-widest text-text-muted block mb-1">
                    Método
                  </span>
                  <select
                    value={form.method}
                    onChange={(e) => setField("method", e.target.value)}
                    className="w-full bg-background border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-white/20"
                  >
                    <option>bioimpedância</option>
                    <option>adipômetro</option>
                    <option>DEXA</option>
                    <option>antropometria</option>
                  </select>
                </label>
              </Grid>
            </Group>

            <Group title="Circunferências (cm)">
              <Grid>
                {CIRC_FIELDS.map((f) => (
                  <Input
                    key={f.key as string}
                    label={f.label}
                    value={form[f.key as string] ?? ""}
                    onChange={(v) => setField(f.key as string, v)}
                    step="0.1"
                  />
                ))}
              </Grid>
            </Group>

            <Group title="Dobras cutâneas (mm)">
              <Grid>
                {SKINFOLD_FIELDS.map((f) => (
                  <Input
                    key={f.key as string}
                    label={f.label}
                    value={form[f.key as string] ?? ""}
                    onChange={(v) => setField(f.key as string, v)}
                    step="0.1"
                  />
                ))}
              </Grid>
            </Group>

            <div>
              <label className="text-[10px] uppercase tracking-widest text-text-muted block mb-1">
                Observações
              </label>
              <textarea
                value={form.notes}
                onChange={(e) => setField("notes", e.target.value)}
                rows={2}
                className="w-full bg-background border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-white/20 resize-none"
              />
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setAdding(false)}
                className="flex-1 text-xs text-text-muted border border-[var(--color-border)] rounded-input py-2 hover:border-white/20"
              >
                Cancelar
              </button>
              <button
                onClick={save}
                disabled={isPending}
                className="flex-1 text-xs font-medium bg-brand-primary text-on-primary rounded-input py-2 disabled:opacity-60"
              >
                {isPending ? "Salvando..." : "Salvar avaliação"}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* History */}
      {comps.length > 1 && (
        <div className="bg-surface rounded-card border border-[var(--color-border)] p-5">
          <h3 className="text-sm font-semibold text-text-primary mb-4">
            Histórico ({comps.length} registros)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-text-muted border-b border-[var(--color-border)]">
                  <th className="text-left py-2 font-normal uppercase tracking-widest text-[10px]">
                    Data
                  </th>
                  <th className="text-right py-2 font-normal uppercase tracking-widest text-[10px]">
                    Peso
                  </th>
                  <th className="text-right py-2 font-normal uppercase tracking-widest text-[10px]">
                    IMC
                  </th>
                  <th className="text-right py-2 font-normal uppercase tracking-widest text-[10px]">
                    % Gord
                  </th>
                  <th className="text-right py-2 font-normal uppercase tracking-widest text-[10px]">
                    M. muscular
                  </th>
                  <th className="text-right py-2 font-normal uppercase tracking-widest text-[10px]">
                    Cintura
                  </th>
                </tr>
              </thead>
              <tbody>
                {comps.map((c) => (
                  <tr
                    key={c.id}
                    className="border-b border-white/[0.03] last:border-0"
                  >
                    <td className="py-2 text-text-muted">
                      {new Date(c.recorded_at).toLocaleDateString("pt-BR")}
                    </td>
                    <td className="py-2 text-right text-text-primary">
                      {c.weight_kg ?? "—"}
                    </td>
                    <td className="py-2 text-right text-text-primary">
                      {c.bmi ?? "—"}
                    </td>
                    <td className="py-2 text-right text-text-primary">
                      {c.body_fat_pct ?? "—"}
                    </td>
                    <td className="py-2 text-right text-text-primary">
                      {c.muscle_mass_kg ?? "—"}
                    </td>
                    <td className="py-2 text-right text-text-primary">
                      {c.waist_cm ?? "—"}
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

function Metric({
  label,
  value,
  unit,
  hint,
  hintColor,
}: {
  label: string;
  value: number | string | null | undefined;
  unit?: string;
  hint?: string;
  hintColor?: string;
}) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-widest text-text-muted">{label}</p>
      <p className="text-lg font-bold text-text-primary mt-1">
        {value != null ? (
          <>
            {value}
            {unit && <span className="text-xs text-text-muted ml-1">{unit}</span>}
          </>
        ) : (
          <span className="text-text-muted text-sm">—</span>
        )}
      </p>
      {hint && (
        <p className="text-[10px] mt-0.5" style={{ color: hintColor }}>
          {hint}
        </p>
      )}
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-widest text-brand-primary mb-3">
        {title}
      </p>
      {children}
    </div>
  );
}

function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">{children}</div>;
}

function Input({
  label,
  value,
  onChange,
  step,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  step?: string;
}) {
  return (
    <label className="block">
      <span className="text-[10px] uppercase tracking-widest text-text-muted block mb-1">
        {label}
      </span>
      <input
        type="number"
        step={step}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-background border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-white/20"
        placeholder="—"
      />
    </label>
  );
}
