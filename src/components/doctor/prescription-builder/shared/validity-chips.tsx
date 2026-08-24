// src/components/doctor/prescription-builder/shared/validity-chips.tsx
"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

export const DURATION_PRESETS = [
  { days: 7,   label: "7 dias",  sub: null },
  { days: 14,  label: "14 dias", sub: null },
  { days: 30,  label: "1 mês",   sub: "30 dias" },
  { days: 60,  label: "2 meses", sub: "60 dias" },
  { days: 90,  label: "3 meses", sub: "90 dias" },
  { days: 120, label: "4 meses", sub: "120 dias" },
] as const;

export function computeValidUntil(start: string, days: number | null): string | null {
  if (!start) return null;
  if (days === null) return null;
  const d = new Date(start + "T00:00:00");
  if (isNaN(d.getTime())) return null;
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

interface Props {
  validFrom: string;
  validUntil: string | null;
  defaultDays: number;
  onChange: (next: { validFrom: string; validUntil: string | null }) => void;
}

export function ValidityChips({ validFrom, validUntil, defaultDays, onChange }: Props) {
  const [customMode, setCustomMode] = useState(false);

  const computeDays = (): number | "infinite" | "custom" => {
    if (validUntil === null) return "infinite";
    const a = new Date(validFrom + "T00:00:00");
    const b = new Date(validUntil + "T00:00:00");
    if (isNaN(a.getTime()) || isNaN(b.getTime())) return "custom";
    const diff = Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
    const preset = DURATION_PRESETS.find((p) => p.days === diff);
    return preset ? diff : "custom";
  };

  const current = computeDays();

  function pick(days: number | null) {
    setCustomMode(false);
    onChange({ validFrom, validUntil: computeValidUntil(validFrom, days) });
  }

  function changeStart(newStart: string) {
    const days = current === "infinite" ? null : (typeof current === "number" ? current : defaultDays);
    onChange({ validFrom: newStart, validUntil: computeValidUntil(newStart, days) });
  }

  return (
    <div className="space-y-2">
      <div className="flex items-end gap-3">
        <div>
          <label className="text-[10px] uppercase tracking-widest text-text-muted block mb-1">
            Início
          </label>
          <input
            type="date"
            value={validFrom}
            onChange={(e) => changeStart(e.target.value)}
            className="bg-background border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-white/20"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {DURATION_PRESETS.map((p) => {
          const active = current === p.days;
          return (
            <button
              key={p.days}
              type="button"
              onClick={() => pick(p.days)}
              title={p.sub ?? undefined}
              className={cn(
                "text-[11px] px-2.5 py-1 rounded-badge border transition-colors",
                active
                  ? "bg-brand-primary-soft-10 text-brand-primary border-brand-primary-soft-30"
                  : "bg-[var(--material-control)] text-text-muted border-[var(--color-border)] hover:text-text-primary"
              )}
            >
              {p.label}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => pick(null)}
          className={cn(
            "text-[11px] px-2.5 py-1 rounded-badge border transition-colors",
            current === "infinite"
              ? "bg-brand-primary-soft-10 text-brand-primary border-brand-primary-soft-30"
              : "bg-[var(--material-control)] text-text-muted border-[var(--color-border)] hover:text-text-primary"
          )}
        >
          Sem fim
        </button>
        <button
          type="button"
          onClick={() => setCustomMode((v) => !v)}
          className={cn(
            "text-[11px] px-2.5 py-1 rounded-badge border transition-colors",
            customMode || current === "custom"
              ? "bg-brand-primary-soft-10 text-brand-primary border-brand-primary-soft-30"
              : "bg-[var(--material-control)] text-text-muted border-[var(--color-border)] hover:text-text-primary"
          )}
        >
          Personalizar →
        </button>
      </div>

      {(customMode || current === "custom") && (
        <div>
          <label className="text-[10px] uppercase tracking-widest text-text-muted block mb-1">
            Vigência — fim
          </label>
          <input
            type="date"
            value={validUntil ?? ""}
            onChange={(e) => onChange({ validFrom, validUntil: e.target.value || null })}
            className="bg-background border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-white/20"
          />
        </div>
      )}

      <p className="text-[10px] text-text-muted/70">
        {validUntil
          ? `Vigente de ${new Date(validFrom).toLocaleDateString("pt-BR")} a ${new Date(validUntil).toLocaleDateString("pt-BR")}`
          : `Vigente a partir de ${new Date(validFrom).toLocaleDateString("pt-BR")} (sem fim definido)`}
      </p>
    </div>
  );
}
