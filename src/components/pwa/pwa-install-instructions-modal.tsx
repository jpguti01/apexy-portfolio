'use client';

import { useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus, Share, X, Check } from 'lucide-react';
import { useFocusTrap } from '@/hooks/use-focus-trap';

type Props = {
  open: boolean;
  onClose: () => void;
};

const STEPS = [
  {
    icon: Share,
    text: 'Toque em **Compartilhar** ⬆ na barra inferior do Safari.',
  },
  {
    icon: Plus,
    text: 'Role e toque em **Adicionar à Tela de Início**.',
  },
  {
    icon: Check,
    text: 'Toque em **Adicionar** no canto superior direito.',
  },
];

function Bold({ children }: { children: string }) {
  // Renderiza **texto** como <strong>
  const parts = children.split(/\*\*(.+?)\*\*/g);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 0 ? part : <strong key={i} className="text-text-primary">{part}</strong>,
      )}
    </>
  );
}

export function PwaInstallInstructionsModal({ open, onClose }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(open, dialogRef, onClose);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          data-testid="pwa-modal-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.12 }}
          onClick={onClose}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-install-title"
            className="material-bar w-full max-w-[480px] max-h-[80vh] overflow-y-auto rounded-2xl"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.12 }}
            onClick={(e) => e.stopPropagation()}
          >
            <header className="flex items-center justify-between border-b border-[var(--color-border)] px-5 py-4">
              <h2 id="pwa-install-title" className="font-syne text-base font-semibold text-text-primary">
                Instalar Apexy no iPhone
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar"
                className="apple-quiet-button flex h-8 w-8 items-center justify-center"
              >
                <X size={14} />
              </button>
            </header>

            <ol role="list" className="px-5 py-5 space-y-4">
              {STEPS.map((step, idx) => {
                const Icon = step.icon;
                return (
                  <li key={idx} className="flex items-start gap-3">
                    <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-brand-primary/15 text-xs font-semibold text-brand-primary">
                      {idx + 1}
                    </div>
                    <div className="flex flex-1 items-center gap-2.5 pt-0.5">
                      <Icon size={16} className="flex-shrink-0 text-text-muted" strokeWidth={1.8} />
                      <p className="text-sm leading-relaxed text-text-muted">
                        <Bold>{step.text}</Bold>
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>

            <div className="border-t border-[var(--color-border)] bg-[var(--material-control)]/40 px-5 py-3">
              <p className="text-xs text-text-muted">
                Pronto! O ícone do Apexy aparece junto com seus apps.
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
