"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Trash2, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { MemoryFact } from "@/lib/apex/memory";

const KEY_LABELS: Record<string, string> = {
  allergy: "Alergia",
  dietary_restriction: "Restrição alimentar",
  dislike: "Não gosta",
  preference: "Preferência",
  injury: "Lesão",
  medical_condition: "Condição clínica",
  medication: "Medicamento",
  training_history: "Histórico de treino",
  work_schedule: "Rotina de trabalho",
  preferred_meal_time: "Horário de refeição",
  goal_emotional: "Motivação",
  milestone: "Marco",
  note: "Nota",
};

const KEY_ACCENT: Record<string, string> = {
  allergy: "bg-brand-red/10 border-brand-red/30 text-brand-red",
  dietary_restriction: "bg-brand-orange/10 border-brand-orange/30 text-brand-orange",
  injury: "bg-brand-orange/10 border-brand-orange/30 text-brand-orange",
  medical_condition: "bg-brand-orange/10 border-brand-orange/30 text-brand-orange",
  medication: "bg-purple-500/10 border-purple-500/30 text-purple-500",
};
const KEY_ACCENT_DEFAULT =
  "bg-brand-primary/10 border-brand-primary/30 text-brand-primary";

export function MemoryListClient({ initialFacts }: { initialFacts: MemoryFact[] }) {
  const [facts, setFacts] = useState(initialFacts);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (facts.length === 0) {
    return (
      <div className="bg-app-bg2 border border-border-subtle rounded-cardLg p-8 text-center text-sm text-text-muted">
        O Apex ainda não anotou nada sobre você. Conforme você conversar,
        ele vai salvando coisas relevantes (alergias, preferências, objetivos)
        pra não precisar perguntar de novo.
      </div>
    );
  }

  // Agrupa por key
  const grouped = new Map<string, MemoryFact[]>();
  for (const f of facts) {
    const arr = grouped.get(f.key) ?? [];
    arr.push(f);
    grouped.set(f.key, arr);
  }

  async function handleForget(fact: MemoryFact) {
    if (!fact.id) return;
    setDeleting(fact.id);
    setError(null);
    const supabase = createClient();
    // RLS já permite delete pelo paciente dono.
    const { error: delError } = await supabase
      .from("patient_memory")
      .delete()
      .eq("id", fact.id);
    setDeleting(null);
    if (delError) {
      setError("Erro ao esquecer. Tente novamente.");
      return;
    }
    setFacts((prev) => prev.filter((f) => f.id !== fact.id));
  }

  return (
    <div className="space-y-5">
      {error && (
        <div className="flex items-center gap-2 bg-brand-red/10 border border-brand-red/30 rounded-card px-4 py-3 text-brand-red text-sm">
          <AlertCircle size={15} className="flex-shrink-0" />
          {error}
        </div>
      )}
      {Array.from(grouped.entries()).map(([key, items]) => (
        <section key={key}>
          <p className="font-syne text-[10px] font-bold tracking-[0.14em] uppercase text-text-muted mb-2">
            {KEY_LABELS[key] ?? key}
          </p>
          <div className="space-y-2">
            <AnimatePresence>
              {items.map((f) => (
                <motion.div
                  key={f.id}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className={`flex items-start justify-between gap-3 rounded-card border px-4 py-3 ${
                    KEY_ACCENT[key] ?? KEY_ACCENT_DEFAULT
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-text-primary">{f.value}</p>
                    {f.confidence !== undefined && f.confidence !== 70 && (
                      <p className="text-[10px] text-text-muted mt-0.5">
                        confiança {f.confidence}% · fonte: {f.source}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleForget(f)}
                    disabled={deleting === f.id}
                    aria-label="Esquecer este fato"
                    className="text-text-muted hover:text-brand-red disabled:opacity-40 transition-colors flex-shrink-0"
                  >
                    <Trash2 size={14} />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </section>
      ))}
    </div>
  );
}
