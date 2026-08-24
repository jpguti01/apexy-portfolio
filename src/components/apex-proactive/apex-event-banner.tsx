// src/components/apex-proactive/apex-event-banner.tsx
'use client';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { useApexEvents } from './hooks/use-apex-events';

export function ApexEventBanner() {
  const { banner } = useApexEvents();
  if (!banner) return null;
  const tone = banner.severity === 'critical'
    ? { container: 'border-rose-500/40 bg-rose-500/10', cta: 'bg-rose-500/15 hover:bg-rose-500/25' }
    : { container: 'border-amber-500/40 bg-amber-500/10', cta: 'bg-amber-500/15 hover:bg-amber-500/25' };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-sm text-text-primary ${tone.container}`}
      >
        <div className="flex-1 min-w-0">
          <strong className="font-semibold">{banner.title}</strong>
          <span className="ml-2 text-text-primary/85">{banner.body}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {banner.cta_href && banner.cta_label && (
            <Link
              href={banner.cta_href}
              className={`rounded-full px-3 py-1 text-xs font-medium text-text-primary ${tone.cta}`}
            >
              {banner.cta_label}
            </Link>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
