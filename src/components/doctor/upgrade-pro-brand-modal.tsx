"use client";

import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Check, Lock, Sparkles, X } from "lucide-react";

interface Props {
  open: boolean;
  onClose: () => void;
}

const PERKS = [
  { icon: Sparkles, title: "Catálogo de marcas", desc: "Wickbold, Danone, Whey Growth, Yopro, Activia e +100 marcas brasileiras com tabela nutricional do rótulo." },
  { icon: Sparkles, title: "Marcas próprias ilimitadas", desc: "Cadastre os produtos exatos que seus pacientes consomem — fica privado na sua biblioteca." },
  { icon: Sparkles, title: "Importação CSV em lote", desc: "Suba sua planilha de alimentos personalizados com marca e dados completos." },
  { icon: Sparkles, title: "Diferencial competitivo", desc: "Monte planos que respeitam a preferência real do paciente — pão da marca X, iogurte da marca Y." },
];

export function UpgradeProBrandModal({ open, onClose }: Props) {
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
          >
            <div
              className="absolute inset-0 opacity-30 pointer-events-none"
              style={{
                background:
                  "radial-gradient(circle at 20% 0%, rgba(212, 245, 106, 0.15), transparent 50%), radial-gradient(circle at 80% 100%, rgba(156, 200, 74, 0.15), transparent 50%)",
              }}
            />

            <div className="relative">
              <button
                onClick={onClose}
                className="absolute right-3 top-3 w-7 h-7 flex items-center justify-center text-text-muted hover:text-text-primary transition-colors z-10"
                aria-label="Fechar"
              >
                <X size={15} />
              </button>

              <div className="p-6 pb-4">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-brand-primary/20 to-[#9cc84a]/20 border border-brand-primary-soft-30 flex items-center justify-center mb-4">
                  <Lock size={18} className="text-brand-primary" />
                </div>
                <div className="flex items-center gap-2 mb-1.5">
                  <h2 className="text-lg font-semibold text-text-primary">Catálogo de marcas</h2>
                  <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider font-bold text-app-bg bg-gradient-to-r from-brand-primary to-[#9cc84a] rounded-full px-2 py-0.5">
                    Pro
                  </span>
                </div>
                <p className="text-sm text-text-muted leading-relaxed">
                  Adicionar a marca dos alimentos é exclusivo do plano Pro. Seus pacientes têm preferências reais — atenda elas.
                </p>
              </div>

              <ul className="px-6 space-y-3">
                {PERKS.map((perk) => (
                  <li key={perk.title} className="flex items-start gap-3">
                    <div className="mt-0.5 w-5 h-5 flex-shrink-0 rounded-full bg-brand-primary-soft-15 border border-brand-primary-soft-30 flex items-center justify-center">
                      <Check size={11} className="text-brand-primary" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-text-primary">{perk.title}</p>
                      <p className="text-xs text-text-muted leading-relaxed mt-0.5">{perk.desc}</p>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="p-6 pt-5">
                <Link
                  href="/preferencias/plano"
                  onClick={onClose}
                  className="w-full inline-flex items-center justify-center gap-2 text-sm font-semibold bg-gradient-to-r from-brand-primary to-[#9cc84a] text-app-bg rounded-input py-3 active:scale-[0.99] transition-transform"
                >
                  Conhecer plano Pro
                  <ArrowRight size={14} />
                </Link>
                <button
                  onClick={onClose}
                  className="mt-2 w-full text-xs text-text-muted hover:text-text-primary py-2 transition-colors"
                >
                  Continuar no plano Free
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
