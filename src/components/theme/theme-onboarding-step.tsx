'use client'

import { motion } from 'framer-motion'
import { Check } from 'lucide-react'
import { useTheme } from './use-theme'
import { getAllThemes } from '@/lib/theme/theme-config'
import { ScreenShell } from '@/components/onboarding/screen-shell'
import { cn } from '@/lib/utils'

interface Props {
  onNext: () => void
  onBack: () => void
  stepIndex: number
  totalSteps: number
}

export function ThemeOnboardingStep({ onNext, onBack, stepIndex, totalSteps }: Props) {
  const { theme, setTheme } = useTheme()
  const all = getAllThemes()

  return (
    <ScreenShell
      title="Como você prefere ver o Apex?"
      subtitle="Pode trocar a qualquer momento em Conta."
      onBack={onBack}
      stepIndex={stepIndex}
      totalSteps={totalSteps}
      footer={
        <button
          onClick={onNext}
          className="w-full h-12 rounded-2xl bg-brand-primary text-white font-medium transition-all active:scale-[0.985]"
        >
          Continuar
        </button>
      }
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {all.map((t) => {
          const isActive = t.key === theme
          const isDisabled = t.disabledInPhase1
          return (
            <motion.button
              key={t.key}
              type="button"
              whileTap={isDisabled ? undefined : { scale: 0.97 }}
              onClick={() => { if (!isDisabled) setTheme(t.key) }}
              disabled={isDisabled}
              className={cn(
                'relative aspect-[3/4] rounded-2xl overflow-hidden border-2 transition-all',
                isActive
                  ? 'border-brand-primary'
                  : 'border-[var(--color-border)] hover:border-[var(--color-border-mid)]',
                isDisabled && 'opacity-40 cursor-not-allowed',
              )}
              style={{ backgroundColor: t.swatch }}
              aria-pressed={isActive}
            >
              <div className="absolute inset-0 flex flex-col justify-between p-3">
                <div
                  className={cn(
                    'rounded-lg p-2 backdrop-blur-sm',
                    t.family === 'dark' ? 'bg-[var(--material-active)]' : 'bg-black/[0.05]',
                  )}
                >
                  <div
                    className={cn(
                      'h-1.5 w-3/4 rounded-full mb-1.5',
                      t.family === 'dark' ? 'bg-white/45' : 'bg-black/45',
                    )}
                  />
                  <div
                    className={cn(
                      'h-1.5 w-1/2 rounded-full',
                      t.family === 'dark' ? 'bg-white/25' : 'bg-black/25',
                    )}
                  />
                </div>
                <p
                  className={cn(
                    'text-xs font-semibold leading-none',
                    t.family === 'dark' ? 'text-white/90' : 'text-black/90',
                  )}
                >
                  {t.label}
                </p>
              </div>
              {isActive && (
                <span className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-brand-primary text-white">
                  <Check size={14} strokeWidth={3} />
                </span>
              )}
              {isDisabled && (
                <span className="absolute top-2 left-2 rounded-full bg-black/60 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white/90">
                  Bloqueado
                </span>
              )}
            </motion.button>
          )
        })}
      </div>
    </ScreenShell>
  )
}
