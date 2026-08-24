'use client';

import Image from 'next/image';
import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';

interface Props {
  error?: string | null;
  onRetry?: () => void;
  onContinue?: () => void;
  continuing?: boolean;
}

type StageKey = 'stage_0' | 'stage_1' | 'stage_2' | 'stage_3';

const STAGES: StageKey[] = ['stage_0', 'stage_1', 'stage_2', 'stage_3'];

function ApexSignalMark({ className = '' }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`relative inline-grid h-4 w-4 place-items-center ${className}`}
    >
      <span className="absolute h-3.5 w-3.5 rotate-45 rounded-[5px] border border-current opacity-60" />
      <span className="h-1.5 w-1.5 rounded-full bg-current shadow-[0_0_14px_currentColor]" />
    </span>
  );
}

function StageGlyph({ index, active, done }: { index: number; active: boolean; done: boolean }) {
  return (
    <div
      className={`grid h-8 w-8 flex-shrink-0 place-items-center rounded-full border transition ${
        done || active
          ? 'border-brand-primary/35 bg-brand-primary/15 text-brand-primary'
          : 'border-white/10 bg-white/5 text-text-muted'
      }`}
    >
      <span className="relative h-4 w-4">
        <span
          className="absolute left-1/2 top-0 h-4 w-px -translate-x-1/2 bg-current"
          style={{ opacity: active ? 0.9 : 0.45, transform: `translateX(-50%) rotate(${index * 35}deg)` }}
        />
        <span
          className="absolute left-0 top-1/2 h-px w-4 -translate-y-1/2 bg-current"
          style={{ opacity: done ? 0.95 : 0.45, transform: `translateY(-50%) rotate(${index * -25}deg)` }}
        />
        <span className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-current" />
      </span>
    </div>
  );
}

function PlanAssemblyArtwork({
  progress,
  progressLabel,
}: {
  progress: number;
  progressLabel: string;
}) {
  return (
    <div className="relative min-h-[300px] overflow-hidden rounded-[32px] border border-border-subtle bg-app-bg2 shadow-[0_30px_90px_rgba(0,0,0,0.42)]">
      <Image
        src="/visuals/onboarding-plan-assembly.webp"
        alt=""
        fill
        sizes="(min-width: 768px) 640px, 100vw"
        className="object-cover"
        priority={false}
      />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(5,7,12,0.04),rgba(5,7,12,0.72)_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_48%,transparent_0%,rgba(212,245,106,0.08)_45%,rgba(0,0,0,0.38)_100%)]" />
      <div className="absolute inset-x-5 bottom-5">
        <div className="mb-2 flex items-center justify-between text-xs font-bold text-text-muted">
          <span>{Math.round(progress)}%</span>
          <span>{progressLabel}</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-white/10">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-brand-primary to-brand-blue"
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.35 }}
          />
        </div>
      </div>
    </div>
  );
}

export function GeneratingScreen({ error, onRetry, onContinue, continuing = false }: Props) {
  const t = useTranslations('onboarding');
  const reduced = Boolean(useReducedMotion());
  const [progress, setProgress] = useState(8);

  useEffect(() => {
    if (error) return;
    const id = setInterval(() => {
      setProgress((p) => Math.min(96, p + (p < 48 ? 2.5 : p < 78 ? 1.4 : 0.75)));
    }, 180);
    return () => clearInterval(id);
  }, [error]);

  const activeStage = useMemo(
    () => Math.min(STAGES.length - 1, Math.floor((progress / 100) * STAGES.length)),
    [progress]
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-5 py-10"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_16%,rgba(212,245,106,0.18),transparent_30%),radial-gradient(circle_at_72%_78%,rgba(156,200,74,0.13),transparent_34%)]" />
      <div className="pointer-events-none absolute inset-0 opacity-[0.18] [background-image:linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] [background-size:40px_40px]" />

      <div className="relative z-10 grid w-full max-w-5xl gap-6 md:grid-cols-[minmax(0,1fr)_360px] md:items-center">
        <section className="space-y-5">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-brand-primary/30 bg-brand-primary/10 px-3 py-1 text-xs font-bold text-brand-primary">
              <ApexSignalMark />
              {t('generating.eyebrow')}
            </div>
            <motion.h2
              key={activeStage}
              initial={{ opacity: 0, y: reduced ? 0 : 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-2 text-3xl font-bold leading-tight text-text-primary md:text-4xl"
            >
              {t('generating.title')}
            </motion.h2>
            <p className="max-w-xl text-sm leading-6 text-text-muted">
              {t('generating.subtitle')}
            </p>
          </div>

          <PlanAssemblyArtwork
            progress={progress}
            progressLabel={t('generating.progress_label')}
          />
        </section>

        <aside className="rounded-[28px] border border-border-subtle bg-app-bg2/70 p-4 shadow-[0_24px_70px_rgba(0,0,0,0.3)]">
          {error ? (
            <>
              <p className="mb-2 text-lg font-semibold text-danger">{t('generating.error_title')}</p>
              <p className="mb-6 text-sm text-text-muted">{error}</p>
              <div className="space-y-3">
                {onRetry && (
                  <button type="button" onClick={onRetry} className="btn-primary">
                    {t('generating.retry')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={onContinue}
                  disabled={!onContinue || continuing}
                  className="flex min-h-12 w-full items-center justify-center rounded-[18px] border border-white/15 bg-white/5 px-4 text-sm font-bold text-text-primary transition hover:border-brand-primary/45 hover:bg-brand-primary/10"
                >
                  {continuing ? t('generating.continuing_app') : t('generating.continue_app')}
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="mb-4 text-xs font-bold uppercase tracking-wider text-text-muted">
                {t('generating.signal_label')}
              </p>
              <div className="space-y-2">
                {STAGES.map((key, index) => {
                  const done = index < activeStage;
                  const active = index === activeStage;
                  return (
                    <div
                      key={key}
                      className={`flex min-h-14 items-center gap-3 rounded-[18px] border px-3 py-2 transition ${
                        active
                          ? 'border-brand-primary/45 bg-brand-primary/10 text-text-primary shadow-[0_0_24px_rgba(212,245,106,0.12)]'
                          : done
                            ? 'border-brand-primary/25 bg-brand-primary/10 text-text-primary'
                            : 'border-border-subtle bg-black/18 text-text-muted'
                      }`}
                    >
                      <StageGlyph index={index} active={active} done={done} />
                      <span className="text-sm font-semibold">{t(`generating.stages.${key}`)}</span>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </aside>
      </div>
    </motion.div>
  );
}
