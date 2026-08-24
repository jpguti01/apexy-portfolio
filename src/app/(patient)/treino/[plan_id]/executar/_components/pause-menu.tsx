"use client";

import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import Link from "next/link";
import { WhisperToggleButton } from "@/components/whisper/whisper-toggle-button";

interface Props {
  open: boolean;
  onClose: () => void;
  onResume: () => void;
  onExit: () => void;
  whisperEnabled?: boolean;
}

export function PauseMenu({ open, onClose, onResume, onExit, whisperEnabled }: Props) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end justify-center"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-title"
        >
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-t-card bg-surface border-t border-[var(--color-border)] px-6 pt-6 pb-[max(env(safe-area-inset-bottom),24px)]"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              className="absolute right-4 top-4 w-8 h-8 flex items-center justify-center rounded-full text-text-muted"
            >
              <X size={16} aria-hidden="true" />
            </button>
            <h2 id="pause-title" className="text-lg font-semibold text-text-primary mb-2">
              Treino pausado
            </h2>
            <p className="text-sm text-text-muted mb-6">
              Você pode continuar de onde parou ou sair (perde progresso não enviado).
            </p>
            <div className="space-y-3">
              <button
                type="button"
                onClick={onResume}
                className="w-full h-12 rounded-card bg-brand-primary text-app-bg font-semibold"
              >
                Continuar treino
              </button>
              <button
                type="button"
                onClick={onExit}
                className="w-full h-12 rounded-card border border-[var(--color-border)] text-text-muted text-sm"
              >
                Sair sem salvar
              </button>
            </div>

            {whisperEnabled !== undefined && (
              <div className="mt-6 pt-4 border-t border-[var(--color-border)] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <WhisperToggleButton initialEnabled={whisperEnabled} />
                  <span className="text-xs text-text-muted">Coach por voz</span>
                </div>
                <Link
                  href="/conta/preferencias"
                  className="text-xs text-brand-primary hover:underline"
                >
                  escolher voz →
                </Link>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
