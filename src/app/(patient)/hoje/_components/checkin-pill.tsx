"use client";

import { useState, useTransition } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Edit3, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useUnits } from "@/lib/units/units-provider";
import { kgToLb, lbToKg } from "@/lib/units/convert";
import type { CheckinState, CheckinMood } from "@/lib/hoje/types";

interface Props {
  patientId: string;
  initial: CheckinState;
  todayIso: string; // YYYY-MM-DD
}

const MOOD_TOKEN: Record<CheckinMood, string> = { good: "BOM", neutral: "OK", bad: "BAIXO" };
const MOOD_LABEL: Record<CheckinMood, string> = {
  good: "Me sentindo bem",
  neutral: "Neutro",
  bad: "Me sentindo ruim",
};

export function CheckinPill({ patientId, initial, todayIso }: Props) {
  const { system, formatWeight } = useUnits();
  const isImperial = system === "imperial";
  const [state, setState] = useState<CheckinState>(initial);
  const [editing, setEditing] = useState(initial.kind === "not-done");
  // weightInput é o que o usuário vê/digita (na unidade do sistema); o banco guarda kg.
  const [weightInput, setWeightInput] = useState(
    initial.kind === "done" && initial.weightKg !== null
      ? String(isImperial ? Math.round(kgToLb(initial.weightKg)) : initial.weightKg)
      : ""
  );
  const [showWeight, setShowWeight] = useState(initial.kind === "done" && initial.weightKg !== null);
  const [pending, startTransition] = useTransition();

  function persist(mood: CheckinMood | null, weightKg: number | null) {
    startTransition(async () => {
      const supabase = createClient();
      await supabase
        .from("daily_checkins")
        .upsert(
          // `mood` é armazenado como string ("good"|"neutral"|"bad") em runtime,
          // apesar dos types gerados refletirem schema legado number — cast
          // alinhado com src/lib/hoje/compute-checkin-state.ts.
          { patient_id: patientId, date: todayIso, mood: mood as unknown as number | null, weight_kg: weightKg, source: "app" },
          { onConflict: "patient_id,date" }
        );
      setState({ kind: "done", mood, weightKg });
      setEditing(false);
    });
  }

  function selectMood(mood: CheckinMood) {
    const currentWeight = state.kind === "done" ? state.weightKg : null;
    persist(mood, currentWeight);
  }

  function commitWeight() {
    const sanitized = weightInput.replace(",", ".");
    const n = Number(sanitized);
    if (!Number.isFinite(n) || n <= 0) return;
    // Converte da unidade exibida pra kg canônico antes de salvar.
    const weightKg = isImperial ? lbToKg(n) : n;
    const currentMood = state.kind === "done" ? state.mood : null;
    persist(currentMood, weightKg);
  }

  if (!editing && state.kind === "done") {
    return (
      <div className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-surface border border-[var(--color-border)] text-sm">
        <Check size={14} className="text-brand-primary" aria-hidden="true" />
        <span className="text-text-primary flex-1 truncate">
          Check-in feito hoje
          {state.mood ? ` · ${MOOD_TOKEN[state.mood]}` : ""}
          {state.weightKg !== null ? ` · ${formatWeight(state.weightKg)}` : ""}
        </span>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="text-xs text-text-muted hover:text-text-primary flex items-center gap-1"
          aria-label="Editar check-in"
        >
          <Edit3 size={12} aria-hidden="true" />
          editar
        </button>
      </div>
    );
  }

  const currentMood = state.kind === "done" ? state.mood : null;

  return (
    <div className="px-4 py-2.5 rounded-full bg-surface border border-[var(--color-border)]">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-sm text-text-primary flex-shrink-0">Como você tá hoje?</span>
        <div className="flex items-center gap-1.5 flex-1">
          {(Object.keys(MOOD_TOKEN) as CheckinMood[]).map((m) => (
            <motion.button
              key={m}
              type="button"
              onClick={() => selectMood(m)}
              disabled={pending}
              aria-label={MOOD_LABEL[m]}
              whileTap={{ scale: 1.15 }}
              className={`w-9 h-9 rounded-full flex items-center justify-center text-lg transition-colors ${
                currentMood === m ? "bg-brand-primary-soft-15 border border-brand-primary-soft-30" : "border border-transparent hover:bg-app-bg"
              }`}
            >
              {MOOD_TOKEN[m]}
            </motion.button>
          ))}
        </div>
        {!showWeight ? (
          <button
            type="button"
            onClick={() => setShowWeight(true)}
            className="text-xs text-text-muted hover:text-text-primary border border-[var(--color-border)] rounded-full px-3 py-1"
          >
            + peso
          </button>
        ) : (
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              inputMode="decimal"
              autoFocus
              value={weightInput}
              onChange={(e) => setWeightInput(e.target.value.replace(/[^0-9.,]/g, ""))}
              onBlur={commitWeight}
              onKeyDown={(e) => { if (e.key === "Enter") commitWeight(); }}
              placeholder={isImperial ? "lb" : "kg"}
              className="w-16 bg-app-bg border border-[var(--color-border)] rounded-full px-2 py-1 text-sm text-text-primary text-center font-mono"
              aria-label={isImperial ? "Peso de hoje em libras" : "Peso de hoje em quilos"}
            />
            <button
              type="button"
              onClick={() => { setShowWeight(false); setWeightInput(""); }}
              aria-label="Cancelar peso"
              className="text-text-muted"
            >
              <X size={12} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
      <AnimatePresence>
        {pending && (
          <motion.span
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="sr-only"
            aria-live="polite"
          >
            Salvando check-in
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

