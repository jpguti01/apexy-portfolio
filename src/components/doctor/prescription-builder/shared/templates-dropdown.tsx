// src/components/doctor/prescription-builder/shared/templates-dropdown.tsx
"use client";

import { useEffect, useState } from "react";
import { ChevronDown, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/types/database";

type MealTemplate = Tables<"meal_templates">;
type SessionTemplate = Tables<"session_templates">;
type Template = MealTemplate | SessionTemplate;

interface Props {
  kind: "nutrition" | "workout";
  doctorId: string | null;
  onPick: (template: Template) => void;
}

export function TemplatesDropdown({ kind, doctorId, onPick }: Props) {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!doctorId) return;
    const supabase = createClient();
    const table = kind === "nutrition" ? "meal_templates" : "session_templates";
    supabase.from(table).select("*").eq("doctor_id", doctorId).order("created_at", { ascending: false })
      .then(({ data }) => setTemplates((data ?? []) as Template[]));
  }, [kind, doctorId]);

  if (templates.length === 0) return null;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-center gap-2 py-3 border border-dashed border-[var(--color-border-mid)] rounded-card text-sm text-text-muted hover:text-brand-primary hover:border-brand-primary-soft-30 transition-colors"
      >
        <Plus size={14} /> Adicionar de meus templates <ChevronDown size={12} />
      </button>
      {open && (
        <>
          <button className="fixed inset-0 z-40 cursor-default" onClick={() => setOpen(false)} aria-label="Fechar" />
          <div className="absolute left-0 right-0 top-full mt-1 z-50 bg-surface border border-[var(--color-border)] rounded-input shadow-lg overflow-hidden max-h-64 overflow-y-auto">
            {templates.map((t) => {
              const itemsCount = kind === "nutrition"
                ? Number((((t as MealTemplate).payload as { foods_json?: unknown[] }).foods_json ?? []).length)
                : Number((((t as SessionTemplate).payload as { exercises?: unknown[] }).exercises ?? []).length);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => { onPick(t); setOpen(false); }}
                  className="w-full text-left px-3 py-2 text-sm text-text-primary hover:bg-[var(--material-control)] flex items-center justify-between"
                >
                  <span>{t.name}</span>
                  <span className="text-[11px] text-text-muted">{itemsCount} {kind === "nutrition" ? "alimentos" : "exercícios"}</span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
