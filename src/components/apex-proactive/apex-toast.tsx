'use client';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, X } from 'lucide-react';
import { ApexyIconBadge } from '@/components/brand/apexy-icon-badge';
import type { ApexEventRow } from '@/lib/apex-proactive/types';

interface Props {
  event: ApexEventRow;
  onUndo: () => void;
  onClose: () => void;
}

export function ApexToast({ event, onUndo, onClose }: Props) {
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        className="pointer-events-auto fixed bottom-20 left-4 right-4 z-50 flex items-center justify-between gap-3 rounded-xl border border-lime-500/30 bg-slate-950/95 px-3 py-2.5 text-sm text-slate-100 shadow-xl backdrop-blur"
      >
        <div className="min-w-0 flex flex-1 items-center gap-2"><ApexyIconBadge icon={Bot} tone="lime" size="xs" /><span className="min-w-0"><span className="font-medium">{event.title}</span><span className="ml-1 opacity-80">{event.body}</span></span></div>
        <div className="flex shrink-0 items-center gap-2">
          {event.cta_label && (
            <button
              onClick={onUndo}
              className="text-xs font-semibold text-lime-400 underline underline-offset-2"
            >
              {event.cta_label}
            </button>
          )}
          <button
            aria-label="Fechar"
            onClick={onClose}
            className="opacity-60 hover:opacity-100"
          >
            <X size={14} />
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

