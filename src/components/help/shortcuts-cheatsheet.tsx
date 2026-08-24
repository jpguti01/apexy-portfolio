'use client';

import { useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { getShortcutsForPortal } from '@/lib/help/shortcuts';

type Props = {
  open: boolean;
  onClose: () => void;
  portal: 'patient' | 'doctor';
};

export function ShortcutsCheatsheet({ open, onClose, portal }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(open, dialogRef, onClose);
  const groups = getShortcutsForPortal(portal);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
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
            aria-labelledby="shortcuts-cheatsheet-title"
            className="material-bar w-full max-w-[520px] max-h-[80vh] overflow-y-auto rounded-2xl"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.12 }}
            onClick={(e) => e.stopPropagation()}
          >
            <header className="flex items-center justify-between border-b border-[var(--color-border)] px-5 py-4">
              <h2 id="shortcuts-cheatsheet-title" className="font-syne text-base font-semibold text-text-primary">
                Atalhos de teclado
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

            <div className="px-5 py-4 space-y-5">
              {groups.length === 0 && (
                <p className="text-sm text-text-muted">Nenhum atalho disponível.</p>
              )}
              {groups.map((group) => (
                <section key={group.label}>
                  <h3 className="mb-2 text-[10px] uppercase tracking-[0.1em] text-text-muted">
                    {group.label}
                  </h3>
                  <ul className="space-y-1.5">
                    {group.entries.map((entry) => (
                      <li
                        key={entry.label}
                        className="flex items-center justify-between gap-3 px-1 py-1 text-sm text-text-primary"
                      >
                        <span>{entry.label}</span>
                        <span className="flex items-center gap-1">
                          {entry.keys.map((key, i) => (
                            <kbd
                              key={i}
                              className="rounded border border-[var(--color-border)] bg-[var(--material-control)] px-1.5 py-0.5 text-[10px] font-mono text-text-primary"
                            >
                              {key}
                            </kbd>
                          ))}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
