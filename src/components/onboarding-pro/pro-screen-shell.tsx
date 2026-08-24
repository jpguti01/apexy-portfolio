'use client'

import { motion } from 'framer-motion'
import { ApexySymbol } from '@/components/brand/apexy-logo'
import { cn } from '@/lib/utils'

interface Props {
  /** 1-indexed step (1..5). */
  step: number
  totalSteps: number
  /** Left-side panel content (hero, terminal, form preview, etc). */
  leftPanel: React.ReactNode
  /** Right-side panel content (form, action area). */
  rightPanel: React.ReactNode
  /** Optional override — go full-bleed (no split). Used for step 5 (Live). */
  fullBleed?: boolean
  /** Hide the back button (e.g. on first step). */
  hideBack?: boolean
  onBack?: () => void
  className?: string
}

/**
 * Two-column split-screen shell for the professional onboarding.
 *
 * On md+: 50/50 split. On smaller: stacks (left panel above, right below).
 * Includes the brand mark in the top-left corner of the left panel and a
 * 5-segment progress indicator at the top of the right panel.
 *
 * fullBleed mode skips the split and renders rightPanel full-width — used
 * on the final celebration screen which spans the whole frame.
 */
export function ProScreenShell({
  step,
  totalSteps,
  leftPanel,
  rightPanel,
  fullBleed = false,
  hideBack = false,
  onBack,
  className,
}: Props) {
  if (fullBleed) {
    return (
      <motion.div
        data-design="2.0"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
        className={cn(
          'min-h-screen w-full bg-[var(--color-bg)]',
          className,
        )}
      >
        <div className="mx-auto w-full max-w-5xl px-5 md:px-8 py-8 md:py-12">
          <ProgressBar step={step} totalSteps={totalSteps} />
          {rightPanel}
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div
      data-design="2.0"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.32 }}
      className={cn(
        'min-h-screen w-full bg-[var(--color-bg)] lg:grid lg:grid-cols-[minmax(0,0.95fr)_minmax(420px,1.05fr)]',
        className,
      )}
    >
      {/* Left panel — hero, demo, preview */}
      <aside className="relative flex min-h-[38vh] flex-col overflow-hidden p-6 sm:p-8 lg:min-h-screen lg:p-10 xl:p-14">
        <div className="flex items-center gap-2 z-10">
          <ApexySymbol size={28} />
          <span className="font-syne text-sm font-extrabold tracking-[0.18em] text-text-primary">
            APEXY
          </span>
        </div>
        <div className="relative z-10 flex-1 flex flex-col justify-center">
          {leftPanel}
        </div>
      </aside>

      {/* Right panel — form, actions */}
      <section className="flex flex-col px-6 py-8 sm:px-8 lg:px-10 lg:py-12 xl:px-14">
        <ProgressBar step={step} totalSteps={totalSteps} />

        <div className="mt-8 flex-1 lg:flex lg:flex-col lg:justify-center">
          {rightPanel}
        </div>

        {!hideBack && onBack && (
          <div className="mt-6">
            <button
              type="button"
              onClick={onBack}
              className="text-sm text-text-muted hover:text-text-primary transition-colors inline-flex items-center gap-1.5"
            >
              ← Voltar
            </button>
          </div>
        )}
      </section>
    </motion.div>
  )
}

function ProgressBar({ step, totalSteps }: { step: number; totalSteps: number }) {
  return (
    <div className="flex gap-1.5">
      {Array.from({ length: totalSteps }).map((_, i) => {
        const filled = i < step
        return (
          <div
            key={i}
            className={cn(
              'flex-1 h-[3px] rounded-full transition-colors',
              filled ? 'bg-brand-primary' : 'bg-[var(--material-control)]',
            )}
          />
        )
      })}
    </div>
  )
}
