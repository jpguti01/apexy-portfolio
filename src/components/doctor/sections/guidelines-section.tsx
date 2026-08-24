"use client";

import { useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/types/database";

type Guideline = Tables<"guidelines">;

const CATEGORIES = [
  "Alimentação",
  "Hidratação",
  "Sono",
  "Atividade física",
  "Comportamental",
  "Jejum intermitente",
  "Geral",
];

const TEMPLATES = [
  {
    title: "Hidratação diária",
    category: "Hidratação",
    content:
      "Meta de água: 35 ml × peso corporal. Distribuir ao longo do dia, evitando grandes volumes nas refeições principais. Iniciar o dia com 500 ml em jejum.",
  },
  {
    title: "Regras da alimentação consciente",
    category: "Comportamental",
    content:
      "1. Mastigue cada garfada entre 20-30 vezes.\n2. Faça as refeições sentado, sem celular ou TV.\n3. Pare quando estiver satisfeito — não precisa terminar o prato.\n4. Respeite as pausas de 3-4h entre refeições.",
  },
  {
    title: "Estratégia pré-treino",
    category: "Atividade física",
    content:
      "Até 60min antes: 1 fonte de carboidrato + 1 proteína leve (ex.: banana + pasta de amendoim). Hidratação: 300-500 ml de água.",
  },
];

export function GuidelinesSection({
  patientId,
  doctorId,
  initial,
}: {
  patientId: string;
  doctorId: string;
  initial: Guideline[];
}) {
  const [items, setItems] = useState(initial);
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const [form, setForm] = useState({
    title: "",
    category: "Geral",
    content: "",
  });

  function reset() {
    setForm({ title: "", category: "Geral", content: "" });
    setAdding(false);
    setEditingId(null);
  }

  function loadInto(g: Guideline) {
    setForm({
      title: g.title,
      category: g.category ?? "Geral",
      content: g.content,
    });
    setEditingId(g.id);
    setAdding(true);
  }

  function applyTemplate(t: (typeof TEMPLATES)[number]) {
    setForm({ title: t.title, category: t.category, content: t.content });
    setAdding(true);
  }

  async function save() {
    if (!form.title.trim() || !form.content.trim()) return;
    const supabase = createClient();
    startTransition(async () => {
      const payload = {
        patient_id: patientId,
        doctor_id: doctorId || null,
        title: form.title,
        category: form.category,
        content: form.content,
      };

      if (editingId) {
        const { data } = await supabase
          .from("guidelines")
          .update({ ...payload, updated_at: new Date().toISOString() })
          .eq("id", editingId)
          .select()
          .single();
        if (data) setItems((prev) => prev.map((g) => (g.id === data.id ? data : g)));
      } else {
        const { data } = await supabase
          .from("guidelines")
          .insert(payload)
          .select()
          .single();
        if (data) setItems((prev) => [data, ...prev]);
      }
      reset();
    });
  }

  async function remove(id: string) {
    if (!confirm("Remover esta orientação?")) return;
    const supabase = createClient();
    setItems((prev) => prev.filter((g) => g.id !== id));
    await supabase.from("guidelines").delete().eq("id", id);
  }

  return (
    <div className="space-y-4">
      <div className="bg-surface rounded-card border border-[var(--color-border)] p-5">
        {!adding ? (
          <div>
            <button
              onClick={() => setAdding(true)}
              className="w-full text-sm text-brand-primary border border-brand-primary-soft-30 rounded-input py-2 hover:bg-brand-primary-soft-10 mb-3"
            >
              + Nova orientação
            </button>
            <p className="text-[10px] uppercase tracking-widest text-text-muted mb-2">
              Templates prontos
            </p>
            <div className="flex flex-wrap gap-2">
              {TEMPLATES.map((t) => (
                <button
                  key={t.title}
                  onClick={() => applyTemplate(t)}
                  className="text-xs text-text-muted border border-[var(--color-border)] rounded-input px-3 py-1.5 hover:border-white/20 hover:text-text-primary"
                >
                  {t.title}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="text-[10px] uppercase tracking-widest text-text-muted block mb-1">
                  Título
                </label>
                <input
                  autoFocus
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="inp"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase tracking-widest text-text-muted block mb-1">
                  Categoria
                </label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="inp"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-widest text-text-muted block mb-1">
                Conteúdo
              </label>
              <textarea
                rows={6}
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                className="inp resize-none"
                placeholder="Digite a orientação completa..."
              />
            </div>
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
                {isPending ? "Salvando..." : editingId ? "Atualizar" : "Salvar"}
              </button>
            </div>
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <div className="bg-surface rounded-card border border-[var(--color-border)] p-8 text-center">
          <p className="text-sm text-text-muted">
            Nenhuma orientação cadastrada.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((g) => (
            <div
              key={g.id}
              className="bg-surface rounded-card border border-[var(--color-border)] p-5"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="text-sm font-semibold text-text-primary">{g.title}</p>
                  {g.category && (
                    <span className="text-[10px] px-2 py-0.5 rounded-badge bg-[var(--material-control)] text-text-muted uppercase tracking-widest mt-1 inline-block">
                      {g.category}
                    </span>
                  )}
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => loadInto(g)}
                    className="text-[11px] text-text-muted hover:text-brand-primary px-2"
                  >
                    ✎
                  </button>
                  <button
                    onClick={() => remove(g.id)}
                    className="text-[11px] text-text-muted hover:text-danger px-2"
                  >
                    ✕
                  </button>
                </div>
              </div>
              <p className="text-sm text-text-muted whitespace-pre-wrap leading-relaxed">
                {g.content}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
