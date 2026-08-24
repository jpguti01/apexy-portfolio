"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, X } from "lucide-react";

const STORAGE_KEY = "apex-food-library-tour-seen-v1";

export interface TourStep {
  /** data-tour-id do elemento alvo */
  targetId: string;
  title: string;
  description: string;
  /** Lado preferencial do popover. Default "bottom". */
  position?: "top" | "bottom" | "left" | "right";
}

interface Props {
  steps: TourStep[];
  /** Permite trigger manual (ex: botão de "ver tour novamente"). Quando ausente,
   *  o tour roda automaticamente na primeira visita (controlado por localStorage). */
  forceOpen?: boolean;
  onClose?: () => void;
}

interface Rect { top: number; left: number; width: number; height: number }

/** Calcula posição da popover relativa ao target rect + viewport. */
function popoverPos(target: Rect, position: TourStep["position"], popoverW: number, popoverH: number): { top: number; left: number; arrow: { side: "t" | "b" | "l" | "r"; offset: number } } {
  const margin = 12;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const targetCenterX = target.left + target.width / 2;
  const targetCenterY = target.top + target.height / 2;

  // Tenta posição preferida; se sair da viewport, escolhe melhor lado
  const positions: Record<NonNullable<TourStep["position"]>, { top: number; left: number; arrow: { side: "t" | "b" | "l" | "r"; offset: number } }> = {
    bottom: {
      top: target.top + target.height + margin,
      left: Math.max(margin, Math.min(targetCenterX - popoverW / 2, vw - popoverW - margin)),
      arrow: { side: "t", offset: targetCenterX - Math.max(margin, Math.min(targetCenterX - popoverW / 2, vw - popoverW - margin)) },
    },
    top: {
      top: target.top - popoverH - margin,
      left: Math.max(margin, Math.min(targetCenterX - popoverW / 2, vw - popoverW - margin)),
      arrow: { side: "b", offset: targetCenterX - Math.max(margin, Math.min(targetCenterX - popoverW / 2, vw - popoverW - margin)) },
    },
    right: {
      top: Math.max(margin, Math.min(targetCenterY - popoverH / 2, vh - popoverH - margin)),
      left: target.left + target.width + margin,
      arrow: { side: "l", offset: targetCenterY - Math.max(margin, Math.min(targetCenterY - popoverH / 2, vh - popoverH - margin)) },
    },
    left: {
      top: Math.max(margin, Math.min(targetCenterY - popoverH / 2, vh - popoverH - margin)),
      left: target.left - popoverW - margin,
      arrow: { side: "r", offset: targetCenterY - Math.max(margin, Math.min(targetCenterY - popoverH / 2, vh - popoverH - margin)) },
    },
  };

  const pref = position ?? "bottom";
  const candidate = positions[pref];

  // Verifica overflow da posição preferida; se overflow, troca pro melhor fallback
  const overflowsBottom = candidate.top + popoverH > vh - margin;
  const overflowsTop = candidate.top < margin;
  if (pref === "bottom" && overflowsBottom) return positions.top;
  if (pref === "top" && overflowsTop) return positions.bottom;

  return candidate;
}

export function FoodLibraryTour({ steps, forceOpen, onClose }: Props) {
  const [mounted, setMounted] = useState(false);
  const [active, setActive] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [targetRect, setTargetRect] = useState<Rect | null>(null);
  const [popoverPosition, setPopoverPosition] = useState<{ top: number; left: number; arrow: { side: "t" | "b" | "l" | "r"; offset: number } } | null>(null);

  useEffect(() => { setMounted(true); }, []);

  // Decide se ativa: forceOpen → sempre; senão checa localStorage
  useEffect(() => {
    if (!mounted) return;
    if (forceOpen) {
      setActive(true);
      setStepIdx(0);
      return;
    }
    try {
      if (localStorage.getItem(STORAGE_KEY) !== "1") {
        // Pequeno delay pra UI montar antes de procurar targets
        const t = setTimeout(() => setActive(true), 600);
        return () => clearTimeout(t);
      }
    } catch { /* noop */ }
  }, [mounted, forceOpen]);

  // Mede target rect + posição do popover. Recalcula em scroll/resize.
  useLayoutEffect(() => {
    if (!active) return;
    const step = steps[stepIdx];
    if (!step) return;

    function update() {
      const target = document.querySelector(`[data-tour-id="${step.targetId}"]`);
      if (!target) {
        setTargetRect(null);
        setPopoverPosition(null);
        return;
      }
      const rect = target.getBoundingClientRect();
      const r = { top: rect.top, left: rect.left, width: rect.width, height: rect.height };
      setTargetRect(r);
      const popW = 320;
      const popH = 160;
      setPopoverPosition(popoverPos(r, step.position, popW, popH));
    }
    update();
    // Scroll into view com timeout pra dar tempo de medir
    const target = document.querySelector(`[data-tour-id="${step.targetId}"]`);
    target?.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(update, 350);

    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [active, stepIdx, steps]);

  function next() {
    if (stepIdx + 1 >= steps.length) finish();
    else setStepIdx(stepIdx + 1);
  }

  function finish() {
    setActive(false);
    setStepIdx(0);
    try { localStorage.setItem(STORAGE_KEY, "1"); } catch { /* noop */ }
    onClose?.();
  }

  if (!mounted || !active) return null;

  const step = steps[stepIdx];
  if (!step || !targetRect || !popoverPosition) return null;

  return createPortal(
    <div data-design="2.0" className="fixed inset-0 z-[300] pointer-events-none">
      {/* Backdrop com cutout via dois divs ao redor do target */}
      <div
        className="absolute inset-0 bg-black/55 transition-opacity pointer-events-auto"
        onClick={finish}
        aria-hidden
      />
      {/* Highlight ring no target (sem cobrir) */}
      <div
        className="absolute pointer-events-none rounded-md ring-2 ring-brand-primary ring-offset-2 ring-offset-black/40 transition-all"
        style={{
          top: targetRect.top - 4,
          left: targetRect.left - 4,
          width: targetRect.width + 8,
          height: targetRect.height + 8,
          boxShadow: "0 0 0 9999px rgba(0,0,0,0.55)",
        }}
        aria-hidden
      />
      {/* Popover */}
      <div
        className="absolute pointer-events-auto bg-surface border border-[var(--color-border-mid)] rounded-card shadow-2xl p-4 w-80"
        style={{ top: popoverPosition.top, left: popoverPosition.left, background: "var(--color-bg2)" }}
        role="dialog"
        aria-label={step.title}
      >
        {/* Arrow */}
        <ArrowDecor side={popoverPosition.arrow.side} offset={popoverPosition.arrow.offset} />

        <div className="flex items-start justify-between gap-2 mb-2">
          <span className="text-[10px] uppercase tracking-widest text-text-muted/70">
            {stepIdx + 1} / {steps.length}
          </span>
          <button
            onClick={finish}
            className="w-6 h-6 -mt-1 -mr-1 flex items-center justify-center rounded text-text-muted/60 hover:text-text-primary transition-colors"
            aria-label="Fechar tour"
          >
            <X size={13} />
          </button>
        </div>

        <h3 className="text-sm font-semibold text-text-primary mb-1.5">{step.title}</h3>
        <p className="text-xs text-text-muted leading-relaxed mb-4">{step.description}</p>

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={finish}
            className="text-[11px] text-text-muted hover:text-text-primary transition-colors"
          >
            Pular
          </button>
          <button
            type="button"
            onClick={next}
            className="inline-flex items-center gap-1.5 text-xs font-medium bg-brand-primary text-on-primary rounded-input px-3 py-1.5 active:scale-[0.98] transition-transform"
          >
            {stepIdx + 1 === steps.length ? "Concluir" : "Próximo"}
            <ArrowRight size={11} />
          </button>
        </div>

        {/* Step dots */}
        <div className="flex items-center justify-center gap-1 mt-3 pt-3 border-t border-[var(--color-hairline)]">
          {steps.map((_, i) => (
            <span
              key={i}
              className={`w-1.5 h-1.5 rounded-full transition-colors ${i === stepIdx ? "bg-brand-primary" : "bg-text-muted/30"}`}
              aria-hidden
            />
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
}

function ArrowDecor({ side, offset }: { side: "t" | "b" | "l" | "r"; offset: number }) {
  // Triângulo apontando pra fora do popover na direção do target.
  // `offset` é a distância em px do canto até o ponto de apoio.
  const base = "absolute w-0 h-0 border-solid border-transparent";
  switch (side) {
    case "t":
      return (
        <span
          className={`${base} border-l-8 border-r-8 border-b-8`}
          style={{
            top: -8,
            left: Math.max(12, Math.min(offset, 320 - 28)),
            borderBottomColor: "var(--color-bg2)",
          }}
        />
      );
    case "b":
      return (
        <span
          className={`${base} border-l-8 border-r-8 border-t-8`}
          style={{
            bottom: -8,
            left: Math.max(12, Math.min(offset, 320 - 28)),
            borderTopColor: "var(--color-bg2)",
          }}
        />
      );
    case "l":
      return (
        <span
          className={`${base} border-t-8 border-b-8 border-r-8`}
          style={{
            left: -8,
            top: Math.max(12, Math.min(offset, 160 - 28)),
            borderRightColor: "var(--color-bg2)",
          }}
        />
      );
    case "r":
      return (
        <span
          className={`${base} border-t-8 border-b-8 border-l-8`}
          style={{
            right: -8,
            top: Math.max(12, Math.min(offset, 160 - 28)),
            borderLeftColor: "var(--color-bg2)",
          }}
        />
      );
  }
}
