"use client";

import { useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/types/database";

type Supplement = Tables<"supplements">;

const SUGGESTIONS = [
  "Whey protein",
  "Creatina monohidratada",
  "Ômega 3 (EPA/DHA)",
  "Vitamina D3",
  "Magnésio glicinato",
  "Complexo B",
  "Colágeno hidrolisado",
  "Cafeína",
  "Glutamina",
  "Probiótico",
];

export function SupplementsSection({
  patientId,
  doctorId,
  initial,
}: {
  patientId: string;
  doctorId: string;
  initial: Supplement[];
}) {
  const [items, setItems] = useState(initial);
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const [form, setForm] = useState({
    name: "",
    dosage: "",
    frequency: "",
    timing: "",
    duration: "",
    goal: "",
    observations: "",
    start_date: new Date().toISOString().split("T")[0],
    end_date: "",
  });

  function reset() {
    setForm({
      name: "",
      dosage: "",
      frequency: "",
      timing: "",
      duration: "",
      goal: "",
      observations: "",
      start_date: new Date().toISOString().split("T")[0],
      end_date: "",
    });
    setAdding(false);
    setEditingId(null);
  }

  function loadInto(s: Supplement) {
    setForm({
      name: s.name,
      dosage: s.dosage ?? "",
      frequency: s.frequency ?? "",
      timing: s.timing ?? "",
      duration: s.duration ?? "",
      goal: s.goal ?? "",
      observations: s.observations ?? "",
      start_date: s.start_date ?? new Date().toISOString().split("T")[0],
      end_date: s.end_date ?? "",
    });
    setEditingId(s.id);
    setAdding(true);
  }

  async function save() {
    if (!form.name.trim()) return;
    const supabase = createClient();
    startTransition(async () => {
      const payload = {
        patient_id: patientId,
        doctor_id: doctorId || null,
        name: form.name,
        dosage: form.dosage || null,
        frequency: form.frequency || null,
        timing: form.timing || null,
        duration: form.duration || null,
        goal: form.goal || null,
        observations: form.observations || null,
        start_date: form.start_date || null,
        end_date: form.end_date || null,
        active: true,
      };

      if (editingId) {
        const { data } = await supabase
          .from("supplements")
          .update({ ...payload, updated_at: new Date().toISOString() })
          .eq("id", editingId)
          .select()
          .single();
        if (data) setItems((prev) => prev.map((s) => (s.id === data.id ? data : s)));
      } else {
        const { data } = await supabase
          .from("supplements")
          .insert(payload)
          .select()
          .single();
        if (data) setItems((prev) => [data, ...prev]);
      }
      reset();
    });
  }

  async function toggleActive(s: Supplement) {
    const supabase = createClient();
    setItems((prev) =>
      prev.map((x) => (x.id === s.id ? { ...x, active: !s.active } : x))
    );
    await supabase
      .from("supplements")
      .update({ active: !s.active, updated_at: new Date().toISOString() })
      .eq("id", s.id);
  }

  async function remove(id: string) {
    if (!confirm("Remover suplemento?")) return;
    const supabase = createClient();
    setItems((prev) => prev.filter((s) => s.id !== id));
    await supabase.from("supplements").delete().eq("id", id);
  }

  const active = items.filter((s) => s.active);
  const inactive = items.filter((s) => !s.active);

  return (
    <div className="space-y-4">
      <div className="bg-surface rounded-card border border-[var(--color-border)] p-5">
        {!adding ? (
          <div>
            <button
              onClick={() => setAdding(true)}
              className="w-full text-sm text-brand-primary border border-brand-primary-soft-30 rounded-input py-2 hover:bg-brand-primary-soft-10"
            >
              + Prescrever suplemento
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <label className="text-[10px] uppercase tracking-widest text-text-muted block mb-1">
                Suplemento
              </label>
              <input
                autoFocus
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                list="supp-suggestions"
                className="inp"
                placeholder="Nome do suplemento"
              />
              <datalist id="supp-suggestions">
                {SUGGESTIONS.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Dosagem">
                <input
                  value={form.dosage}
                  onChange={(e) => setForm({ ...form, dosage: e.target.value })}
                  className="inp"
                  placeholder="ex: 30g, 500mg"
                />
              </Field>
              <Field label="Frequência">
                <input
                  value={form.frequency}
                  onChange={(e) => setForm({ ...form, frequency: e.target.value })}
                  className="inp"
                  placeholder="ex: 1x ao dia"
                />
              </Field>
              <Field label="Horário">
                <input
                  value={form.timing}
                  onChange={(e) => setForm({ ...form, timing: e.target.value })}
                  className="inp"
                  placeholder="ex: pré-treino"
                />
              </Field>
              <Field label="Duração">
                <input
                  value={form.duration}
                  onChange={(e) => setForm({ ...form, duration: e.target.value })}
                  className="inp"
                  placeholder="ex: 90 dias"
                />
              </Field>
              <Field label="Início">
                <input
                  type="date"
                  value={form.start_date}
                  onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                  className="inp"
                />
              </Field>
              <Field label="Término">
                <input
                  type="date"
                  value={form.end_date}
                  onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                  className="inp"
                />
              </Field>
            </div>
            <Field label="Objetivo">
              <input
                value={form.goal}
                onChange={(e) => setForm({ ...form, goal: e.target.value })}
                className="inp"
              />
            </Field>
            <Field label="Observações">
              <textarea
                rows={2}
                value={form.observations}
                onChange={(e) => setForm({ ...form, observations: e.target.value })}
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
                {isPending ? "Salvando..." : editingId ? "Atualizar" : "Prescrever"}
              </button>
            </div>
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <div className="bg-surface rounded-card border border-[var(--color-border)] p-8 text-center">
          <p className="text-sm text-text-muted">Nenhum suplemento prescrito.</p>
        </div>
      ) : (
        <>
          {active.length > 0 && (
            <div>
              <p className="text-[10px] uppercase tracking-widest text-brand-primary mb-2">
                Ativos ({active.length})
              </p>
              <div className="space-y-2">
                {active.map((s) => (
                  <SupplementCard
                    key={s.id}
                    supp={s}
                    onEdit={() => loadInto(s)}
                    onToggle={() => toggleActive(s)}
                    onDelete={() => remove(s.id)}
                  />
                ))}
              </div>
            </div>
          )}
          {inactive.length > 0 && (
            <div>
              <p className="text-[10px] uppercase tracking-widest text-text-muted mb-2">
                Encerrados ({inactive.length})
              </p>
              <div className="space-y-2">
                {inactive.map((s) => (
                  <SupplementCard
                    key={s.id}
                    supp={s}
                    onEdit={() => loadInto(s)}
                    onToggle={() => toggleActive(s)}
                    onDelete={() => remove(s.id)}
                  />
                ))}
              </div>
            </div>
          )}
        </>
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

function SupplementCard({
  supp,
  onEdit,
  onToggle,
  onDelete,
}: {
  supp: Supplement;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
}) {
  return (
    <div
      className={`bg-surface rounded-card border p-4 ${
        supp.active ? "border-[var(--color-border)]" : "border-[var(--color-hairline)] opacity-70"
      }`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-semibold text-text-primary">{supp.name}</p>
          <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1 text-xs text-text-muted">
            {supp.dosage && <span>{supp.dosage}</span>}
            {supp.frequency && <span>· {supp.frequency}</span>}
            {supp.timing && <span>· {supp.timing}</span>}
            {supp.duration && <span>· {supp.duration}</span>}
          </div>
          {supp.goal && (
            <p className="text-xs text-brand-primary mt-1">Objetivo: {supp.goal}</p>
          )}
          {supp.observations && (
            <p className="text-xs text-text-muted mt-2">{supp.observations}</p>
          )}
        </div>
        <div className="flex gap-1">
          <button
            onClick={onToggle}
            className="text-[10px] px-2 py-1 rounded-badge bg-[var(--material-control)] text-text-muted hover:text-text-primary"
          >
            {supp.active ? "Encerrar" : "Reativar"}
          </button>
          <button
            onClick={onEdit}
            className="text-[11px] text-text-muted hover:text-brand-primary px-2"
          >
            ✎
          </button>
          <button
            onClick={onDelete}
            className="text-[11px] text-text-muted hover:text-danger px-2"
          >
            ✕
          </button>
        </div>
      </div>
    </div>
  );
}
