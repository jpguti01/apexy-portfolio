"use client";

import { useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/types/database";

type Consultation = Tables<"consultations">;

interface Props {
  patientId: string;
  doctorId: string;
  initial: Consultation[];
}

const TYPES: Record<string, string> = {
  primeira: "Primeira consulta",
  retorno: "Retorno",
  reavaliacao: "Reavaliação",
  urgencia: "Urgência",
};

export function ConsultationsSection({ patientId, doctorId, initial }: Props) {
  const [items, setItems] = useState(initial);
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const [form, setForm] = useState({
    consultation_date: new Date().toISOString().split("T")[0],
    type: "retorno",
    chief_complaint: "",
    anamnesis_summary: "",
    clinical_observations: "",
    conduct: "",
    next_steps: "",
    weight_kg: "",
    body_fat_pct: "",
    goals_text: "",
  });

  function reset() {
    setForm({
      consultation_date: new Date().toISOString().split("T")[0],
      type: "retorno",
      chief_complaint: "",
      anamnesis_summary: "",
      clinical_observations: "",
      conduct: "",
      next_steps: "",
      weight_kg: "",
      body_fat_pct: "",
      goals_text: "",
    });
    setAdding(false);
    setEditingId(null);
  }

  function loadInto(c: Consultation) {
    setForm({
      consultation_date: c.consultation_date.split("T")[0],
      type: c.type,
      chief_complaint: c.chief_complaint ?? "",
      anamnesis_summary: c.anamnesis_summary ?? "",
      clinical_observations: c.clinical_observations ?? "",
      conduct: c.conduct ?? "",
      next_steps: c.next_steps ?? "",
      weight_kg: c.weight_kg != null ? String(c.weight_kg) : "",
      body_fat_pct: c.body_fat_pct != null ? String(c.body_fat_pct) : "",
      goals_text: c.goals_text ?? "",
    });
    setEditingId(c.id);
    setAdding(true);
  }

  async function save() {
    const supabase = createClient();
    startTransition(async () => {
      const payload = {
        patient_id: patientId,
        doctor_id: doctorId || null,
        consultation_date: new Date(form.consultation_date + "T12:00:00").toISOString(),
        type: form.type,
        chief_complaint: form.chief_complaint || null,
        anamnesis_summary: form.anamnesis_summary || null,
        clinical_observations: form.clinical_observations || null,
        conduct: form.conduct || null,
        next_steps: form.next_steps || null,
        weight_kg: form.weight_kg === "" ? null : Number(form.weight_kg),
        body_fat_pct: form.body_fat_pct === "" ? null : Number(form.body_fat_pct),
        goals_text: form.goals_text || null,
      };

      if (editingId) {
        const { data } = await supabase
          .from("consultations")
          .update({ ...payload, updated_at: new Date().toISOString() })
          .eq("id", editingId)
          .select()
          .single();
        if (data) {
          setItems((prev) => prev.map((c) => (c.id === data.id ? data : c)));
        }
      } else {
        const { data } = await supabase
          .from("consultations")
          .insert(payload)
          .select()
          .single();
        if (data) {
          setItems((prev) =>
            [...prev, data].sort((a, b) =>
              b.consultation_date.localeCompare(a.consultation_date)
            )
          );
        }
      }
      reset();
    });
  }

  async function remove(id: string) {
    if (!confirm("Remover este registro?")) return;
    const supabase = createClient();
    setItems((prev) => prev.filter((c) => c.id !== id));
    await supabase.from("consultations").delete().eq("id", id);
  }

  return (
    <div className="space-y-4">
      <div className="bg-surface rounded-card border border-[var(--color-border)] p-5">
        {!adding ? (
          <button
            onClick={() => setAdding(true)}
            className="w-full text-sm text-brand-primary border border-brand-primary-soft-30 rounded-input py-2 hover:bg-brand-primary-soft-10"
          >
            + Registrar consulta
          </button>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Data">
                <input
                  type="date"
                  value={form.consultation_date}
                  onChange={(e) =>
                    setForm({ ...form, consultation_date: e.target.value })
                  }
                  className="inp"
                />
              </Field>
              <Field label="Tipo">
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                  className="inp"
                >
                  {Object.entries(TYPES).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Peso (kg)">
                <input
                  type="number"
                  step="0.1"
                  value={form.weight_kg}
                  onChange={(e) =>
                    setForm({ ...form, weight_kg: e.target.value })
                  }
                  className="inp"
                />
              </Field>
              <Field label="% Gordura">
                <input
                  type="number"
                  step="0.1"
                  value={form.body_fat_pct}
                  onChange={(e) =>
                    setForm({ ...form, body_fat_pct: e.target.value })
                  }
                  className="inp"
                />
              </Field>
            </div>
            <Field label="Queixa principal">
              <textarea
                rows={2}
                value={form.chief_complaint}
                onChange={(e) =>
                  setForm({ ...form, chief_complaint: e.target.value })
                }
                className="inp resize-none"
              />
            </Field>
            <Field label="Resumo da anamnese">
              <textarea
                rows={2}
                value={form.anamnesis_summary}
                onChange={(e) =>
                  setForm({ ...form, anamnesis_summary: e.target.value })
                }
                className="inp resize-none"
              />
            </Field>
            <Field label="Observações clínicas">
              <textarea
                rows={3}
                value={form.clinical_observations}
                onChange={(e) =>
                  setForm({ ...form, clinical_observations: e.target.value })
                }
                className="inp resize-none"
              />
            </Field>
            <Field label="Conduta">
              <textarea
                rows={2}
                value={form.conduct}
                onChange={(e) => setForm({ ...form, conduct: e.target.value })}
                className="inp resize-none"
              />
            </Field>
            <Field label="Próximos passos">
              <textarea
                rows={2}
                value={form.next_steps}
                onChange={(e) =>
                  setForm({ ...form, next_steps: e.target.value })
                }
                className="inp resize-none"
              />
            </Field>
            <div className="flex gap-2">
              <button
                onClick={reset}
                className="flex-1 text-xs text-text-muted border border-[var(--color-border)] rounded-input py-2"
              >
                Cancelar
              </button>
              <button
                onClick={save}
                disabled={isPending}
                className="flex-1 text-xs font-medium bg-brand-primary text-on-primary rounded-input py-2 disabled:opacity-60"
              >
                {isPending ? "Salvando..." : editingId ? "Atualizar" : "Salvar consulta"}
              </button>
            </div>
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <div className="bg-surface rounded-card border border-[var(--color-border)] p-8 text-center">
          <p className="text-sm text-text-muted">
            Nenhuma consulta registrada ainda.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((c) => (
            <div
              key={c.id}
              className="bg-surface rounded-card border border-[var(--color-border)] p-5"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] px-2 py-0.5 rounded-badge bg-brand-primary-soft-10 text-brand-primary font-medium uppercase tracking-widest">
                      {TYPES[c.type] ?? c.type}
                    </span>
                    <span className="text-xs text-text-muted">
                      {new Date(c.consultation_date).toLocaleDateString("pt-BR", {
                        day: "2-digit",
                        month: "long",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                  {(c.weight_kg != null || c.body_fat_pct != null) && (
                    <div className="flex gap-3 mt-2 text-xs text-text-muted">
                      {c.weight_kg != null && (
                        <span>Peso: <strong className="text-text-primary">{c.weight_kg} kg</strong></span>
                      )}
                      {c.body_fat_pct != null && (
                        <span>% Gord: <strong className="text-text-primary">{c.body_fat_pct}%</strong></span>
                      )}
                    </div>
                  )}
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => loadInto(c)}
                    className="text-[11px] text-text-muted hover:text-brand-primary px-2"
                  >
                    ✎
                  </button>
                  <button
                    onClick={() => remove(c.id)}
                    className="text-[11px] text-text-muted hover:text-danger px-2"
                  >
                    ✕
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                {c.chief_complaint && (
                  <Line label="Queixa" value={c.chief_complaint} />
                )}
                {c.clinical_observations && (
                  <Line label="Observações" value={c.clinical_observations} />
                )}
                {c.conduct && <Line label="Conduta" value={c.conduct} />}
                {c.next_steps && <Line label="Próximos passos" value={c.next_steps} />}
              </div>
            </div>
          ))}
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

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-widest text-text-muted">{label}</p>
      <p className="text-sm text-text-primary whitespace-pre-wrap">{value}</p>
    </div>
  );
}
