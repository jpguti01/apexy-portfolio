"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Award, Coins, Crown, Gift, Sparkles, Trophy, X } from "lucide-react";

const ONBOARDED_KEY = "apx-rewards-onboarded-v1";

interface Step {
  icon: typeof Coins;
  title: string;
  description: string;
  highlight: string;
  rgb: string;
}

const STEPS: Step[] = [
  {
    icon: Coins,
    title: "Você ganha por usar",
    description:
      "Cada consulta paga, paciente do marketplace, avaliação 5★ e conteúdo publicado vira pontos. Plano Pro multiplica 1.5×, Master 2×.",
    highlight: "Em média, 500-1.000 pts/mês com uso normal",
    rgb: "var(--color-primary-rgb)",
  },
  {
    icon: Trophy,
    title: "Missões turbinam o ganho",
    description:
      "Toda segunda você recebe 3 missões aleatórias. Completar todas pode dobrar seus pontos da semana, fácil.",
    highlight: "Até +1.000 pts bônus por semana",
    rgb: "168 85 247",
  },
  {
    icon: Gift,
    title: "Troca por benefícios reais",
    description:
      "Desde 500 pts (mensagens Apex extras) até 15.000 pts (Master por 30 dias). Recompensas curadas por valor real — quanto maior o prêmio, mais o esforço.",
    highlight: "Master 30d = 15.000 pts (R$ 199 de valor)",
    rgb: "234 179 8",
  },
  {
    icon: Award,
    title: "Indique colegas, ganhem juntos",
    description:
      "Compartilhe seu link único. Quem usa ganha 10% off na primeira fatura. Você ganha R$ 30 + 300 pts por conversão.",
    highlight: "5 indicações pagantes = 1 mês grátis bônus",
    rgb: "212 175 95",
  },
];

export function RewardsOnboarding() {
  const [open, setOpen] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const seen = localStorage.getItem(ONBOARDED_KEY);
      if (!seen) {
        // Pequeno delay pra não competir com hidratação inicial
        const t = setTimeout(() => setOpen(true), 600);
        return () => clearTimeout(t);
      }
    } catch {
      /* ignored */
    }
  }, []);

  function close(persist = true) {
    setOpen(false);
    if (persist) {
      try {
        localStorage.setItem(ONBOARDED_KEY, new Date().toISOString());
      } catch {
        /* ignored */
      }
    }
  }

  if (!open) return null;

  const step = STEPS[stepIdx];
  const isLast = stepIdx === STEPS.length - 1;
  const Icon = step.icon;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-in fade-in duration-200"
      style={{ background: "rgba(7, 11, 20, 0.7)", backdropFilter: "blur(4px)" }}
      onClick={() => close()}
    >
      <div
        className="relative bg-surface border border-[var(--color-border)] rounded-card max-w-md w-full p-6 md:p-8 shadow-2xl animate-in slide-in-from-bottom-4 duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={() => close()}
          aria-label="Fechar"
          className="absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-[var(--material-active)] transition-colors"
        >
          <X size={14} />
        </button>

        {/* Header */}
        <div className="flex items-center gap-2 mb-6">
          <div className="flex items-center gap-1.5">
            <Sparkles size={12} className="text-brand-primary" />
            <span className="text-[10px] uppercase tracking-widest text-text-muted">Bem-vindo ao Apex Rewards</span>
          </div>
        </div>

        {/* Step content */}
        <div className="mb-6">
          <span
            className="inline-flex items-center justify-center w-14 h-14 rounded-full mb-4"
            style={{
              background: `linear-gradient(135deg, rgb(${step.rgb} / 0.22), rgb(${step.rgb} / 0.06))`,
              border: `1px solid rgb(${step.rgb} / 0.35)`,
              color: `rgb(${step.rgb})`,
            }}
          >
            <Icon size={26} strokeWidth={1.85} />
          </span>

          <h2
            className="text-2xl font-bold text-text-primary mb-2 leading-tight"
            style={{ letterSpacing: "-0.01em" }}
          >
            {step.title}
          </h2>
          <p className="text-sm text-text-muted leading-relaxed mb-3">{step.description}</p>
          <div
            className="rounded-input border px-3 py-2 text-xs font-medium"
            style={{
              background: `rgb(${step.rgb} / 0.08)`,
              borderColor: `rgb(${step.rgb} / 0.25)`,
              color: `rgb(${step.rgb})`,
            }}
          >
            {step.highlight}
          </div>
        </div>

        {/* Progress dots */}
        <div className="flex items-center justify-center gap-1.5 mb-6">
          {STEPS.map((s, i) => (
            <button
              key={i}
              onClick={() => setStepIdx(i)}
              aria-label={`Ir para passo ${i + 1}`}
              className="w-1.5 h-1.5 rounded-full transition-all"
              style={{
                background:
                  i === stepIdx
                    ? `rgb(${s.rgb})`
                    : i < stepIdx
                    ? `rgb(${s.rgb} / 0.4)`
                    : "var(--color-border)",
                width: i === stepIdx ? 16 : 6,
              }}
            />
          ))}
        </div>

        {/* CTAs */}
        <div className="flex items-center justify-between gap-3">
          <button
            onClick={() => (stepIdx > 0 ? setStepIdx(stepIdx - 1) : close())}
            className="text-xs text-text-muted hover:text-text-primary transition-colors"
          >
            {stepIdx > 0 ? "Voltar" : "Pular"}
          </button>
          <button
            onClick={() => {
              if (isLast) close();
              else setStepIdx(stepIdx + 1);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold rounded-input px-4 py-2.5 hover:opacity-90 transition-opacity"
            style={{
              background: `linear-gradient(135deg, rgb(${step.rgb}), rgb(${step.rgb} / 0.85))`,
              color: "var(--color-on-primary, #0a0a0d)",
            }}
          >
            {isLast ? (
              <>
                Começar a ganhar
                <Crown size={12} />
              </>
            ) : (
              <>
                Próximo
                <ArrowRight size={12} />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
