"use client";

import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Check, Dumbbell, X } from "lucide-react";

interface Props {
  open: boolean;
  onClose: () => void;
  exerciseName?: string;
  requiredTier?: "pro" | "master";
}

const PERKS_PRO = [
  { title: "Catálogo Pro de exercícios", desc: "150+ variações: isoladores específicos, mobilidade avançada, antebraço, pescoço." },
  { title: "Modelos 3D interativos", desc: "Veja cada exercício em 3D rotacionável + descrição detalhada de execução, erros comuns e RPE." },
  { title: "Substituição automática", desc: "Falta equipamento? Sugestões compatíveis por padrão de movimento em 1 clique." },
  { title: "Volume semanal por grupo", desc: "Mapa de calor mostra desequilíbrio entre quadríceps/posterior, peito/costas, etc." },
];

const PERKS_MASTER = [
  { title: "Catálogo Master de exercícios", desc: "50+ exercícios avançados: planche, front lever, levantamentos olímpicos completos." },
  { title: "Tudo do Pro incluído", desc: "150+ variações Pro + modelos 3D + substituição + mapa de calor de volume." },
  { title: "Personalização atleta", desc: "Periodização para atletas, fases de transição e blocos específicos." },
  { title: "Atendimento presencial", desc: "Liberação de modalidade presencial pra pacientes premium." },
];

export function UpgradeProExerciseModal({ open, onClose, exerciseName, requiredTier = "pro" }: Props) {
  const isMaster = requiredTier === "master";
  const perks = isMaster ? PERKS_MASTER : PERKS_PRO;
  const tierLabel = isMaster ? "Master" : "Pro";
  const tierGradient = isMaster
    ? "from-[#A855F7] to-[#9cc84a]"
    : "from-brand-primary to-[#9cc84a]";

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={onClose}
        >
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
          <motion.div
            initial={{ y: 12, scale: 0.97 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 12, scale: 0.97 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md bg-surface border border-[var(--color-border)] rounded-card shadow-2xl overflow-hidden"
            role="dialog"
            aria-modal="true"
            aria-labelledby="upgrade-exercise-title"
          >
            <div
              className="absolute inset-0 opacity-30 pointer-events-none"
              style={{
                background: isMaster
                  ? "radial-gradient(circle at 20% 0%, rgba(168, 85, 247, 0.15), transparent 50%), radial-gradient(circle at 80% 100%, rgba(156, 200, 74, 0.15), transparent 50%)"
                  : "radial-gradient(circle at 20% 0%, rgba(212, 245, 106, 0.15), transparent 50%), radial-gradient(circle at 80% 100%, rgba(156, 200, 74, 0.15), transparent 50%)",
              }}
            />

            <div className="relative">
              <button
                onClick={onClose}
                className="absolute right-3 top-3 w-7 h-7 flex items-center justify-center text-text-muted hover:text-text-primary transition-colors z-10"
                aria-label="Fechar"
              >
                <X size={15} aria-hidden="true" />
              </button>

              <div className="p-6 pb-4">
                <div className={`w-12 h-12 rounded-full bg-gradient-to-br ${tierGradient}/20 border border-brand-primary-soft-30 flex items-center justify-center mb-4`}>
                  <Dumbbell size={18} className="text-brand-primary" aria-hidden="true" />
                </div>
                <div className="flex items-center gap-2 mb-1.5">
                  <h2 id="upgrade-exercise-title" className="text-lg font-semibold text-text-primary">
                    {exerciseName ? `"${exerciseName}"` : "Exercício exclusivo"}
                  </h2>
                  <span className={`inline-flex items-center gap-1 text-[10px] uppercase tracking-wider font-bold text-app-bg bg-gradient-to-r ${tierGradient} rounded-full px-2 py-0.5`}>
                    {tierLabel}
                  </span>
                </div>
                <p className="text-sm text-text-muted leading-relaxed">
                  {exerciseName ? "Este exercício é " : "Esta categoria é "}
                  exclusiva do plano <strong className="text-text-primary">{tierLabel}</strong>.
                  Desbloqueie o catálogo completo + recursos avançados.
                </p>
              </div>

              <ul className="px-6 space-y-3">
                {perks.map((perk) => (
                  <li key={perk.title} className="flex items-start gap-3">
                    <div className="mt-0.5 w-5 h-5 flex-shrink-0 rounded-full bg-brand-primary-soft-15 border border-brand-primary-soft-30 flex items-center justify-center">
                      <Check size={11} className="text-brand-primary" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-text-primary">{perk.title}</p>
                      <p className="text-xs text-text-muted leading-relaxed mt-0.5">{perk.desc}</p>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="p-6 pt-5 flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 text-sm text-text-muted hover:text-text-primary border border-[var(--color-border)] rounded-input py-2.5 px-4 transition-colors"
                >
                  Agora não
                </button>
                <Link
                  href="/preferencias/plano"
                  className={`flex-1 text-sm font-semibold text-app-bg bg-gradient-to-r ${tierGradient} hover:opacity-95 rounded-input py-2.5 px-4 transition-opacity flex items-center justify-center gap-1.5`}
                >
                  Ver planos
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
