'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Sparkles, MessageCircle, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { useApexEvents } from './hooks/use-apex-events';

const TIME_GREETING_RE = /^(bom dia|boa tarde|boa noite|madrugada)(,?\s+[^.!?]+)?[.!?]\s*/i;

function normalizeBody(text: string): string {
  return text
    .replace(TIME_GREETING_RE, '')
    .replace(/\bHoje e\b/i, 'Hoje é')
    .replace(/\brefeicao-destaque e\b/i, 'refeição-destaque é')
    .replace(/\balmoco\b/i, 'almoço')
    .replace(/\bpra\b/gi, 'para')
    .trim();
}

export function ApexBriefingCard() {
  const { card, markSeen } = useApexEvents();
  const [hover, setHover] = useState({ x: 50, y: 50, active: false });

  function handleMove(e: React.MouseEvent<HTMLElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    setHover({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
      active: true,
    });
  }
  function handleLeave() {
    setHover((h) => ({ ...h, active: false }));
  }

  if (!card) return null;
  const ctaHref = card.cta_href || '/meu-plano';
  const ctaLabel = card.cta_label || 'Ver plano completo';
  const body = normalizeBody(card.body) || card.body;

  return (
    <motion.article
      initial={{ opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      onAnimationComplete={() => !card.seen_at && markSeen(card.id)}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className="relative h-full overflow-hidden rounded-2xl theme-subpanel p-5 backdrop-blur-sm"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-40 w-40 rounded-full bg-brand-primary/20 blur-3xl"
        style={{
          left: `calc(${hover.x}% - 80px)`,
          top: `calc(${hover.y}% - 80px)`,
          opacity: hover.active ? 0.7 : 0.4,
          transition: 'left 220ms ease-out, top 220ms ease-out, opacity 220ms ease-out',
        }}
      />

      <header className="relative mb-3 flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-primary">
          <motion.span
            animate={{ rotate: [0, 12, -8, 0] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
          >
            <Sparkles size={13} />
          </motion.span>
          Insight da IA do dia
        </span>
      </header>

      <h3 className="relative font-syne text-xl font-extrabold leading-tight text-text-primary">
        O próximo passo mais útil agora
      </h3>
      <p className="relative mt-2 text-sm leading-relaxed text-text-primary/90">
        {body}
      </p>

      <div className="relative mt-4 flex flex-wrap items-center gap-2">
        <Link
          href={ctaHref}
          className="inline-flex items-center gap-1.5 rounded-full bg-brand-primary px-4 py-2 font-syne text-xs font-bold text-on-primary transition-transform hover:scale-[1.02]"
        >
          {ctaLabel} <ArrowRight size={13} />
        </Link>
        <Link
          href="/suporte"
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-app-bg2 px-4 py-2 font-syne text-xs font-bold text-text-primary transition-colors hover:border-brand-primary/30 hover:text-brand-primary"
        >
          <MessageCircle size={13} /> Conversar com Apex
        </Link>
      </div>
    </motion.article>
  );
}
