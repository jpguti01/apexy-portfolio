"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { BarChart3, Dumbbell, Lightbulb, Mic, Scale, Utensils, X } from "lucide-react";

const HELP_SEEN_KEY = "apex-voice-help-seen-v1";

const EXAMPLES = [
  {
    icon: Utensils,
    color: "rgb(245 158 11)",
    label: "Registrar refeição",
    examples: [
      "Comi arroz e frango grelhado pro almoço, uns 200g",
      "Tomei um copo de leite com pão de queijo",
      "No jantar comi uma salada com peito de frango",
    ],
  },
  {
    icon: Dumbbell,
    color: "rgb(168 85 247)",
    label: "Registrar treino",
    examples: [
      "Acabei de treinar peito e tríceps, 1 hora",
      "Fiz cardio agora, meia hora",
      "Treino de perna intenso, 45 minutos",
    ],
  },
  {
    icon: Scale,
    color: "rgb(156 200 74)",
    label: "Registrar peso",
    examples: [
      "Tô com 76 quilos hoje",
      "Pesei 78,5 hoje de manhã",
    ],
  },
  {
    icon: BarChart3,
    color: "rgb(212 245 106)",
    label: "Ver stats",
    examples: [
      "Como tá meu dia?",
      "Como tá meu streak?",
      "Quantos macros já comi?",
    ],
  },
];

interface VoiceHelpModalProps {
  open: boolean;
  onClose: () => void;
}

export function VoiceHelpModal({ open, onClose }: VoiceHelpModalProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  if (!open || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-end md:items-center justify-center p-0 md:p-4"
      style={{ background: "rgb(0 0 0 / 0.75)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="w-full md:max-w-lg max-h-[85vh] overflow-y-auto rounded-t-2xl md:rounded-card border p-6 shadow-2xl"
        style={{
          background: "var(--color-bg2, #1a1a1f)",
          borderColor: "var(--color-border, #2a2a30)",
          color: "var(--color-text, #ededee)",
          paddingBottom: "max(env(safe-area-inset-bottom), 1.5rem)",
        }}
      >
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center"
              style={{
                background: "linear-gradient(135deg, var(--color-primary, #d4f56a), rgb(168 85 247))",
              }}
            >
              <Mic size={18} className="text-on-primary" />
            </div>
            <div>
              <h2 className="text-lg font-syne font-bold text-text-primary leading-tight">
                Fale com o Apex
              </h2>
              <p className="text-[11px] text-text-muted">
                Toque o mic, fale natural, solte.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-text-muted hover:text-text-primary p-1"
            aria-label="Fechar"
          >
            <X size={18} />
          </button>
        </div>

        {/* Examples grid */}
        <div className="space-y-3">
          {EXAMPLES.map((group) => {
            const Icon = group.icon;
            return (
              <div
                key={group.label}
                className="rounded-md border p-3"
                style={{
                  borderColor: "var(--color-border, #2a2a30)",
                  background: "rgb(255 255 255 / 0.02)",
                }}
              >
                <div className="flex items-center gap-2 mb-2">
                  <Icon size={14} style={{ color: group.color }} />
                  <span
                    className="text-[11px] uppercase tracking-widest font-semibold"
                    style={{ color: group.color }}
                  >
                    {group.label}
                  </span>
                </div>
                <ul className="space-y-1.5">
                  {group.examples.map((ex, i) => (
                    <li
                      key={i}
                      className="text-[13px] text-text-muted italic leading-snug"
                    >
                      &quot;{ex}&quot;
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        {/* Footer tip */}
        <p className="text-[11px] text-text-muted/70 mt-4 leading-relaxed inline-flex items-start gap-1.5">
          <Lightbulb className="mt-0.5 size-3.5 shrink-0 text-brand-primary" />
          <span>Dica: você tem 30s pra desfazer qualquer ação. Fale em PT-BR natural — pode usar gírias, abreviações, etc.</span>
        </p>

        <button
          onClick={onClose}
          className="w-full mt-4 inline-flex items-center justify-center gap-1.5 text-sm font-medium bg-brand-primary text-on-primary rounded-input py-2.5 active:scale-[0.98] transition-transform"
        >
          Beleza, vou tentar
        </button>
      </div>
    </div>,
    document.body,
  );
}

/**
 * Controla a ajuda do Voice sem abrir modal automaticamente.
 * O modal aparece apenas quando alguma UI chama reopen().
 */
export function useFirstTimeVoiceHelp(): { showHelp: boolean; markSeen: () => void; reopen: () => void } {
  const [showHelp, setShowHelp] = useState(false);

  function markSeen() {
    if (typeof window !== "undefined") localStorage.setItem(HELP_SEEN_KEY, "1");
    setShowHelp(false);
  }

  function reopen() {
    setShowHelp(true);
  }

  return { showHelp, markSeen, reopen };
}
