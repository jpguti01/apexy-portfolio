'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { useTranslations } from 'next-intl';
import { ApexySymbol } from '@/components/brand/apexy-logo';

interface Props {
  nickname: string;
}

export function RevealProMasterScreen({ nickname }: Props) {
  const t = useTranslations('onboarding');
  const name = nickname.trim() || t('reveal_promaster.fallback_name');
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative mx-auto flex min-h-screen w-full max-w-6xl flex-col overflow-hidden px-5 py-8 sm:px-6 lg:px-10"
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[460px] bg-[radial-gradient(circle_at_20%_0%,rgba(212,245,106,0.18),transparent_40%),radial-gradient(circle_at_86%_14%,rgba(167,101,255,0.14),transparent_34%)]" />
      <div className="pointer-events-none absolute inset-0 opacity-[0.12] [background-image:linear-gradient(rgba(255,255,255,0.055)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.055)_1px,transparent_1px)] [background-size:44px_44px]" />

      <div className="relative z-10 grid flex-1 gap-8 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-center">
        <section className="max-w-2xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand-primary/35 bg-brand-primary/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-brand-primary">
            <span className="h-2 w-2 rounded-full bg-brand-primary shadow-[0_0_18px_rgba(212,245,106,0.55)]" />
            Jornada concluida
          </div>
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.1, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="mb-7"
          >
            <ApexySymbol size={96} />
          </motion.div>
          <h1 className="heading-card mb-4 text-4xl leading-tight md:text-5xl lg:text-[64px] lg:leading-[0.96]">
            {t('reveal_promaster.title', { name })}
          </h1>
          <p className="body max-w-xl text-text-muted">
            {t('reveal_promaster.subtitle')}
          </p>
        </section>

        <aside className="rounded-[32px] border border-border-subtle bg-[linear-gradient(180deg,rgba(255,255,255,0.08),rgba(255,255,255,0.025))] p-5 shadow-[0_30px_100px_rgba(0,0,0,0.34)] backdrop-blur-xl sm:p-6">
          <div className="mb-5 rounded-[24px] border border-brand-primary/25 bg-brand-primary/10 p-4">
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-brand-primary">
              Plano ativo
            </p>
            <p className="text-sm leading-6 text-text-muted">
              {t('reveal_promaster.info')}
            </p>
          </div>

          <div className="space-y-3">
            <Link
              href="/hoje?tour=1"
              className="flex min-h-14 w-full items-center justify-center rounded-[20px] bg-brand-primary px-5 py-4 text-base font-bold text-on-primary shadow-[0_18px_40px_rgba(212,245,106,0.24)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            >
              {t('reveal_promaster.start_tour')}
            </Link>
            <Link
              href="/hoje"
              className="flex min-h-14 w-full items-center justify-center rounded-[20px] border border-white/20 bg-black/30 px-5 py-4 text-base font-bold text-text-primary transition hover:border-brand-primary/55 hover:bg-brand-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            >
              {t('reveal_promaster.skip_tour')}
            </Link>
          </div>
        </aside>
      </div>
    </motion.div>
  );
}
