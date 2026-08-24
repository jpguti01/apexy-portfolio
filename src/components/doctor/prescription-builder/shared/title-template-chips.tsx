// src/components/doctor/prescription-builder/shared/title-template-chips.tsx
"use client";

import { cn } from "@/lib/utils";

interface Props {
  templates: readonly string[];
  selected: string | null;
  onPick: (template: string) => void;
}

export function TitleTemplateChips({ templates, selected, onPick }: Props) {
  return (
    <div className="flex flex-wrap gap-1.5 items-center">
      <span className="text-[10px] uppercase tracking-widest text-text-muted mr-1">
        Templates:
      </span>
      {templates.map((t) => {
        const active = selected === t;
        return (
          <button
            key={t}
            type="button"
            onClick={() => onPick(t)}
            className={cn(
              "text-[11px] px-2.5 py-1 rounded-badge border transition-colors",
              active
                ? "bg-brand-primary-soft-10 text-brand-primary border-brand-primary-soft-30"
                : "bg-[var(--material-control)] text-text-muted border-[var(--color-border)] hover:text-text-primary"
            )}
            aria-pressed={active}
          >
            {t}
          </button>
        );
      })}
    </div>
  );
}

const MONTHS_PT = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

export function buildAutoTitle(kind: "nutrition" | "workout", patientName: string | null): string {
  const now = new Date();
  const suffix = `${MONTHS_PT[now.getMonth()]}/${now.getFullYear()}`;
  const base = kind === "nutrition" ? "Plano nutricional" : "Plano de treino";
  if (patientName) return `${base} — ${patientName} — ${suffix}`;
  return `${base} — ${suffix}`;
}

export function buildTemplateTitle(template: string): string {
  const now = new Date();
  return `${template} — ${MONTHS_PT[now.getMonth()]}/${now.getFullYear()}`;
}
