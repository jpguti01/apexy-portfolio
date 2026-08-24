"use client";

// Apex Vision v1 — linha de item editável no result modal.
// Mostra nome, quantidade ajustável, macros calculados, chip confidence,
// e botão remover.

import { Trash2, Sparkles, BookOpen } from "lucide-react";
import type { VisionEnrichedItem, VisionConfidence } from "@/lib/vision/types";

interface Props {
  item: VisionEnrichedItem;
  onQtyChange: (newQtyG: number) => void;
  onRemove: () => void;
}

const CONFIDENCE_STYLES: Record<VisionConfidence, { label: string; cls: string }> = {
  high: {
    label: "alto",
    cls: "bg-brand-primary-soft-15 text-brand-primary border-brand-primary/30",
  },
  medium: {
    label: "médio",
    cls: "bg-amber-500/10 text-amber-300 border-amber-500/30",
  },
  low: {
    label: "baixo",
    cls: "bg-red-500/10 text-red-300 border-red-500/30",
  },
};

export function VisionItemRow({ item, onQtyChange, onRemove }: Props) {
  const conf = CONFIDENCE_STYLES[item.confidence];

  function handleStep(delta: number) {
    const next = Math.max(5, Math.round((item.qty_g + delta) / 5) * 5);
    onQtyChange(next);
  }

  return (
    <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--material-card)] p-4 space-y-3">
      {/* Linha 1: nome + badges + remove */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="font-syne text-base font-medium text-[var(--color-text)] capitalize">
              {item.name}
            </span>
            <span
              className={`text-[9px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded-full border ${conf.cls}`}
              title={`confidence: ${item.confidence}`}
            >
              {conf.label}
            </span>
            {item.matched ? (
              <span
                className="inline-flex items-center gap-1 text-[10px] text-[var(--color-faint)]"
                title={`Match: ${item.matched.canonical_name} (${(item.matched.score * 100).toFixed(0)}%)`}
              >
                <BookOpen className="h-3 w-3" />
                <span className="truncate max-w-[120px]">{item.matched.canonical_name}</span>
              </span>
            ) : (
              <span
                className="inline-flex items-center gap-1 text-[10px] text-[var(--color-faint)]"
                title="Estimativa IA — não consta na biblioteca"
              >
                <Sparkles className="h-3 w-3" />
                IA
              </span>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remover ${item.name}`}
          className="text-[var(--color-faint)] hover:text-red-400 transition p-1"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {/* Linha 2: quantidade editável (stepper -/+) */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => handleStep(-10)}
          aria-label="Diminuir 10g"
          className="h-7 w-7 rounded-full border border-[var(--color-border)] hover:border-brand-primary/50 text-[var(--color-muted)] text-sm font-mono"
        >
          −
        </button>
        <input
          type="number"
          min={5}
          max={5000}
          step={5}
          value={Math.round(item.qty_g)}
          onChange={(e) => {
            const n = Number(e.target.value);
            if (!Number.isNaN(n) && n >= 5 && n <= 5000) onQtyChange(n);
          }}
          className="w-16 h-7 px-2 text-center bg-transparent border border-[var(--color-border)] rounded-md text-[var(--color-text)] text-sm font-mono focus:border-brand-primary outline-none"
        />
        <span className="text-xs text-[var(--color-faint)]">g</span>
        <button
          type="button"
          onClick={() => handleStep(10)}
          aria-label="Aumentar 10g"
          className="h-7 w-7 rounded-full border border-[var(--color-border)] hover:border-brand-primary/50 text-[var(--color-muted)] text-sm font-mono"
        >
          +
        </button>

        {/* Macros calculados */}
        <div className="ml-auto flex items-center gap-3 text-xs text-[var(--color-muted)] font-mono">
          <span title="kcal">
            <span className="text-[var(--color-text)] font-medium">
              {Math.round(item.computed.kcal)}
            </span>{" "}
            kcal
          </span>
          <span title="proteína" className="hidden xs:inline">
            P{Math.round(item.computed.protein_g)}
          </span>
          <span title="carbo" className="hidden xs:inline">
            C{Math.round(item.computed.carb_g)}
          </span>
          <span title="gordura" className="hidden xs:inline">
            G{Math.round(item.computed.fat_g)}
          </span>
        </div>
      </div>
    </div>
  );
}
