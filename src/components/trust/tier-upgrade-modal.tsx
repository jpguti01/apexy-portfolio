'use client';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { Medal } from 'lucide-react';
import type { Tier } from '@/lib/trust/types';
import { TIER_LABEL } from '@/lib/trust/criteria';

interface Props {
  tier: Tier;
  calculatedAt: string;
  onClose: () => void;
}

const BENEFITS: Record<Tier, string[]> = {
  unranked: [],
  bronze: [
    'Selo "Bronze Verificado" no perfil público',
    'Apareçe no marketplace sem aviso de "não verificado"',
  ],
  silver: [
    'Maior visibilidade no marketplace',
    'Selo "Prata" no perfil público',
    'Posição prioritária em "Indicados"',
  ],
  gold: [
    'Posição destacada na home do marketplace',
    'Selo "Ouro" no perfil público',
    'Acesso antecipado a features novas',
  ],
};

const TIER_COLOR: Record<Tier, string> = {
  unranked: '#888',
  bronze: '#cd7f32',
  silver: '#b8c5d0',
  gold: '#d4af37',
};

export function TierUpgradeModal({ tier, calculatedAt, onClose }: Props) {
  if (tier === 'unranked') return null;
  const date = new Date(calculatedAt).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tier-upgrade-title"
      >
        <motion.div
          className="material-bar w-full max-w-md rounded-2xl p-8 text-center"
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.94, opacity: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full"
               style={{ backgroundColor: `${TIER_COLOR[tier]}22` }}>
            <Medal size={48} fill={TIER_COLOR[tier]} color={TIER_COLOR[tier]} />
          </div>
          <h2 id="tier-upgrade-title" className="font-syne text-2xl font-bold">
            Você é {TIER_LABEL[tier]}
          </h2>
          <p className="mt-1 text-sm text-text-muted">Conquistado em {date}.</p>

          <div className="mt-6 space-y-2 text-left">
            <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
              Você desbloqueou
            </p>
            <ul className="space-y-1 text-sm">
              {BENEFITS[tier].map((b) => (
                <li key={b} className="flex items-start gap-2">
                  <span className="mt-1 h-1 w-1 flex-shrink-0 rounded-full bg-brand-primary" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 flex gap-2">
            <Link
              href="/preferencias/nivel"
              className="flex-1 rounded-full bg-brand-primary px-4 py-2 text-sm font-semibold text-black hover:opacity-90"
              onClick={onClose}
            >
              Ver detalhes
            </Link>
            <button
              onClick={onClose}
              className="rounded-full border border-[var(--color-border)] px-4 py-2 text-sm hover:bg-[var(--material-control)]"
            >
              Fechar
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
