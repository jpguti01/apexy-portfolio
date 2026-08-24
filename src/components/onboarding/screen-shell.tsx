'use client';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';

interface Props {
  title?: string;
  subtitle?: string;
  onBack?: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  stepIndex: number;
  totalSteps: number;
  size?: 'default' | 'wide';
}

export function ScreenShell({
  title,
  subtitle,
  onBack,
  children,
  footer,
  stepIndex,
  totalSteps,
  size = 'default',
}: Props) {
  const t = useTranslations('onboarding');
  const progress = ((stepIndex + 1) / totalSteps) * 100;
  const isWide = size === 'wide';

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.32, ease: [0.32, 0.72, 0, 1] }}
      className={cn(
        'relative mx-auto flex min-h-[100dvh] w-full flex-col overflow-x-hidden px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-6 sm:px-6 lg:px-10 lg:py-8',
        isWide ? 'max-w-6xl' : 'max-w-7xl'
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 hidden h-[420px] bg-[radial-gradient(circle_at_20%_0%,rgba(212,245,106,0.16),transparent_38%),radial-gradient(circle_at_82%_8%,rgba(167,101,255,0.12),transparent_34%)] lg:block"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 hidden opacity-[0.12] [background-image:linear-gradient(rgba(255,255,255,0.055)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.055)_1px,transparent_1px)] [background-size:44px_44px] lg:block"
      />

      <div className={cn(
        'relative z-10 mb-6 flex w-full items-center gap-3',
        isWide ? 'mx-auto max-w-5xl' : 'mx-auto max-w-lg lg:max-w-none',
      )}>
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="rounded-full p-2 -ml-2 text-text-muted transition hover:bg-white/[0.05] hover:text-text-primary"
            aria-label={t('shell.back_aria')}
          >
            <ArrowLeft size={20} />
          </button>
        )}
        <div className="flex-1 h-1 metric-rail rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-brand-primary"
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.4 }}
          />
        </div>
      </div>
      <div
        className={cn(
          'relative z-10 flex-1 w-full',
          !isWide && 'lg:grid lg:grid-cols-[minmax(280px,0.88fr)_minmax(420px,1.12fr)] lg:items-center lg:gap-12 xl:gap-16',
        )}
      >
        {(title || subtitle) && (
          <div className={cn(
            'mx-auto w-full max-w-lg',
            !isWide && 'lg:mx-0 lg:max-w-xl lg:self-center',
            isWide && 'max-w-3xl',
          )}>
            <div className="hidden lg:mb-6 lg:flex lg:items-center lg:gap-2">
              <span className="h-2 w-2 rounded-full bg-brand-primary shadow-[0_0_18px_rgba(212,245,106,0.55)]" />
              <span className="font-syne text-[11px] font-extrabold uppercase tracking-[0.22em] text-brand-primary">
                Jornada Apexy
              </span>
            </div>
            {title && (
              <h1 className={cn(
                'heading-card mb-2 text-2xl md:text-3xl',
                !isWide && 'lg:text-[56px] lg:leading-[0.96] xl:text-[64px]',
              )}>
                {title}
              </h1>
            )}
            {subtitle && (
              <p className={cn(
                'body mb-6 text-text-muted',
                !isWide && 'lg:max-w-md lg:text-base lg:leading-7',
              )}>
                {subtitle}
              </p>
            )}
          </div>
        )}

        <div className={cn(
          isWide
            ? 'w-full'
            : 'mx-auto w-full max-w-lg lg:max-w-xl lg:rounded-[32px] lg:border lg:border-border-subtle lg:bg-[linear-gradient(180deg,rgba(255,255,255,0.075),rgba(255,255,255,0.025))] lg:p-6 lg:shadow-[0_30px_100px_rgba(0,0,0,0.34)] lg:backdrop-blur-xl',
          !title && !subtitle && !isWide && 'lg:col-span-2',
        )}>
          {children}
          {footer && <div className={cn('mt-6 space-y-3', isWide ? 'mx-auto w-full max-w-lg' : 'w-full')}>{footer}</div>}
        </div>
      </div>
    </motion.div>
  );
}
