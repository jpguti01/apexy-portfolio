// src/components/doctor/prescription-builder/shared/patient-history-banner.tsx
"use client";

import { useEffect, useState } from "react";
import { Sparkles, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface Props {
  patientId: string;
  kind: "nutrition" | "workout";
  onImport: (planId: string) => void;
}

interface PriorPlan {
  id: string;
  title: string;
  created_at: string;
}

export function PatientHistoryBanner({ patientId, kind, onImport }: Props) {
  const [plan, setPlan] = useState<PriorPlan | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!patientId) { setPlan(null); return; }
    setDismissed(false);
    const supabase = createClient();
    const table = kind === "nutrition" ? "nutrition_plans" : "workout_plans";
    supabase.from(table)
      .select("id, title, created_at")
      .eq("patient_id", patientId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setPlan(data as PriorPlan);
        else setPlan(null);
      });
  }, [patientId, kind]);

  if (!plan || dismissed) return null;

  const dateStr = new Date(plan.created_at).toLocaleDateString("pt-BR", { month: "short", year: "numeric" });

  return (
    <div className="bg-brand-primary-soft-5 border border-brand-primary-soft-20 rounded-input px-3 py-2.5 flex items-center gap-2.5">
      <Sparkles size={14} className="text-brand-primary flex-shrink-0" />
      <p className="text-xs text-text-primary flex-1">
        Já houve plano em <span className="font-semibold">{dateStr}</span>: &quot;{plan.title}&quot;.{" "}
        <button
          type="button"
          onClick={() => onImport(plan.id)}
          className="text-brand-primary hover:underline font-medium"
        >
          Importar último plano →
        </button>
      </p>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="text-text-muted hover:text-text-primary"
        aria-label="Fechar"
      >
        <X size={13} />
      </button>
    </div>
  );
}
