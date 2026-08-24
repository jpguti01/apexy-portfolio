"use client";

import { useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/types/database";

type Anamnese = Tables<"anamneses">;

interface Props {
  patientId: string;
  doctorId: string;
  initial: Anamnese | null;
}

const FIELDS: Array<{
  key: keyof Anamnese;
  label: string;
  multi?: boolean;
  group: string;
}> = [
  { key: "chief_complaint", label: "Queixa principal", multi: true, group: "Queixa" },
  { key: "family_history", label: "Histórico familiar", multi: true, group: "Histórico" },
  { key: "personal_history", label: "Histórico pessoal / patologias", multi: true, group: "Histórico" },
  { key: "medications", label: "Medicações em uso", multi: true, group: "Saúde" },
  { key: "allergies", label: "Alergias / intolerâncias", multi: true, group: "Saúde" },
  { key: "supplements_used", label: "Suplementos em uso", multi: true, group: "Saúde" },
  { key: "habits_smoking", label: "Tabagismo", group: "Hábitos" },
  { key: "habits_alcohol", label: "Consumo de álcool", group: "Hábitos" },
  { key: "habits_sleep", label: "Sono", group: "Hábitos" },
  { key: "habits_physical_activity", label: "Atividade física", multi: true, group: "Hábitos" },
  { key: "intestinal_function", label: "Função intestinal", group: "Fisiologia" },
  { key: "urinary_function", label: "Função urinária", group: "Fisiologia" },
  { key: "menstrual_cycle", label: "Ciclo menstrual", group: "Fisiologia" },
  { key: "food_preferences", label: "Preferências alimentares", multi: true, group: "Alimentação" },
  { key: "food_aversions", label: "Aversões alimentares", multi: true, group: "Alimentação" },
  { key: "meal_times", label: "Horários das refeições", multi: true, group: "Alimentação" },
  { key: "water_intake_liters", label: "Ingestão de água (L/dia)", group: "Alimentação" },
  { key: "observations", label: "Observações gerais", multi: true, group: "Outros" },
];

export function AnamneseSection({ patientId, doctorId, initial }: Props) {
  const [data, setData] = useState<Partial<Anamnese>>(
    initial ?? { patient_id: patientId }
  );
  const [editing, setEditing] = useState(!initial);
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);

  function update<K extends keyof Anamnese>(k: K, v: Anamnese[K]) {
    setData((d) => ({ ...d, [k]: v }));
  }

  async function save() {
    const supabase = createClient();
    startTransition(async () => {
      const payload = { ...data, patient_id: patientId, doctor_id: doctorId || null };
      if (data.id) {
        await supabase
          .from("anamneses")
          .update({ ...payload, updated_at: new Date().toISOString() })
          .eq("id", data.id);
      } else {
        const { data: created } = await supabase
          .from("anamneses")
          .insert(payload as Tables<"anamneses">)
          .select()
          .single();
        if (created) setData(created);
      }
      setSaved(true);
      setEditing(false);
      setTimeout(() => setSaved(false), 1500);
    });
  }

  const groups = Array.from(new Set(FIELDS.map((f) => f.group)));

  return (
    <div className="bg-surface rounded-card border border-[var(--color-border)] p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-sm font-semibold text-text-primary">Anamnese</h2>
          {data.recorded_at && (
            <p className="text-[10px] text-text-muted mt-0.5">
              Atualizada em{" "}
              {new Date(data.updated_at ?? data.recorded_at).toLocaleDateString(
                "pt-BR"
              )}
            </p>
          )}
        </div>
        {!editing ? (
          <button
            onClick={() => setEditing(true)}
            className="text-xs text-brand-primary border border-brand-primary-soft-30 rounded-input px-3 py-1.5 hover:bg-brand-primary-soft-10"
          >
            ✎ Editar
          </button>
        ) : (
          <div className="flex gap-2">
            <button
              onClick={() => setEditing(false)}
              className="text-xs text-text-muted border border-[var(--color-border)] rounded-input px-3 py-1.5"
            >
              Cancelar
            </button>
            <button
              onClick={save}
              disabled={isPending}
              className="text-xs font-medium bg-brand-primary text-on-primary rounded-input px-3 py-1.5 disabled:opacity-60"
            >
              {saved ? "Salvo ✓" : isPending ? "Salvando..." : "Salvar"}
            </button>
          </div>
        )}
      </div>

      <div className="space-y-6">
        {groups.map((g) => (
          <div key={g}>
            <p className="text-[10px] uppercase tracking-widest text-brand-primary mb-3">
              {g}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {FIELDS.filter((f) => f.group === g).map((f) => {
                const value = (data[f.key] ?? "") as string | number;
                const strValue = value == null ? "" : String(value);
                return (
                  <div key={String(f.key)} className={f.multi ? "md:col-span-2" : ""}>
                    <label className="text-[10px] uppercase tracking-widest text-text-muted block mb-1">
                      {f.label}
                    </label>
                    {editing ? (
                      f.multi ? (
                        <textarea
                          value={strValue}
                          onChange={(e) =>
                            update(f.key, e.target.value as Anamnese[typeof f.key])
                          }
                          rows={3}
                          className="w-full bg-background border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-white/20 resize-none"
                          placeholder="—"
                        />
                      ) : (
                        <input
                          type={f.key === "water_intake_liters" ? "number" : "text"}
                          step={f.key === "water_intake_liters" ? "0.1" : undefined}
                          value={strValue}
                          onChange={(e) =>
                            update(
                              f.key,
                              (f.key === "water_intake_liters"
                                ? e.target.value === ""
                                  ? null
                                  : Number(e.target.value)
                                : e.target.value) as Anamnese[typeof f.key]
                            )
                          }
                          className="w-full bg-background border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-white/20"
                          placeholder="—"
                        />
                      )
                    ) : (
                      <p className="text-sm text-text-primary whitespace-pre-wrap min-h-[20px]">
                        {strValue || <span className="text-text-muted">—</span>}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
