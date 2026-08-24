"use client";

import { useState } from "react";
import { AlertTriangle, Plus, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface Props {
  patientId: string;
  initial: string[];
}

export function PatientContraindicationsField({ patientId, initial }: Props) {
  const [items, setItems] = useState<string[]>(initial);
  const [input, setInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function persist(next: string[]) {
    setSaving(true);
    setError(null);
    const supabase = createClient();
    const { error: e } = await supabase
      .from("patients")
      .update({ contraindications: next })
      .eq("id", patientId);
    if (e) setError(e.message);
    setSaving(false);
  }

  function addItem() {
    const v = input.trim();
    if (!v) return;
    if (items.includes(v)) {
      setInput("");
      return;
    }
    const next = [...items, v];
    setItems(next);
    setInput("");
    void persist(next);
  }

  function removeItem(idx: number) {
    const next = items.filter((_, i) => i !== idx);
    setItems(next);
    void persist(next);
  }

  return (
    <div className="rounded-card border border-[var(--color-border)] bg-surface p-4">
      <div className="flex items-center gap-2 mb-2">
        <AlertTriangle size={14} className="text-[var(--color-warning)]" aria-hidden="true" />
        <h3 className="text-sm font-medium text-text-primary">Contraindicações do paciente</h3>
        {saving && <span className="text-[10px] text-text-faint ml-auto">salvando...</span>}
      </div>
      <p className="text-xs text-text-muted mb-3">
        Exercícios cujas contraindicações tocam essa lista são automaticamente ocultos do picker.
      </p>
      <div className="flex gap-2 mb-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addItem(); } }}
          placeholder='ex: "hérnia de disco", "lesão de ombro", "tendinite cotovelo"'
          className="flex-1 bg-app-bg border border-[var(--color-border)] rounded-input px-3 py-1.5 text-sm text-text-primary"
        />
        <button
          type="button"
          onClick={addItem}
          disabled={!input.trim()}
          className="flex items-center gap-1 bg-brand-primary hover:opacity-90 text-app-bg text-xs font-medium rounded-input px-3 py-1.5 disabled:opacity-50"
        >
          <Plus size={12} aria-hidden="true" />
          Adicionar
        </button>
      </div>
      {error && <p className="text-xs text-danger mb-2">{error}</p>}
      <ul className="flex flex-wrap gap-1.5">
        {items.length === 0 ? (
          <li className="text-xs text-text-faint">Nenhuma contraindicação registrada.</li>
        ) : (
          items.map((c, i) => (
            <li key={`${c}-${i}`} className="inline-flex items-center gap-1 bg-app-bg border border-[var(--color-border)] rounded-full text-xs px-2 py-0.5 text-text-primary">
              {c}
              <button
                type="button"
                onClick={() => removeItem(i)}
                aria-label={`Remover ${c}`}
                className="text-text-faint hover:text-danger"
              >
                <X size={10} aria-hidden="true" />
              </button>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
