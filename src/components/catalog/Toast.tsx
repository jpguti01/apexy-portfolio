'use client';

import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';

interface Props {
  message: string | null;
  tone?: 'error' | 'success';
  onDismiss: () => void;
  durationMs?: number;
}

export function Toast({ message, tone = 'error', onDismiss, durationMs = 4000 }: Props) {
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(onDismiss, durationMs);
    return () => clearTimeout(t);
  }, [message, durationMs, onDismiss]);

  const Icon = tone === 'error' ? AlertTriangle : CheckCircle2;
  const color =
    tone === 'error'
      ? 'bg-brand-red/15 text-brand-red border-brand-red/30'
      : 'bg-brand-primary/15 text-brand-primary border-brand-primary/30';

  return (
    <AnimatePresence>
      {message && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ type: 'spring', damping: 20, stiffness: 260 }}
          className={`fixed left-4 right-4 bottom-20 z-50 mx-auto max-w-sm flex items-center gap-3 border rounded-card px-4 py-3 backdrop-blur-md ${color}`}
        >
          <Icon size={18} className="flex-shrink-0" />
          <p className="flex-1 text-[13px] font-syne">{message}</p>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dispensar notificação"
            className="flex-shrink-0 rounded-full p-1 hover:bg-white/5 transition-colors"
          >
            <X size={16} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
