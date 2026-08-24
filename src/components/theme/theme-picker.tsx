'use client'

import { Check } from 'lucide-react'
import { useTheme } from './use-theme'
import { getAllThemes } from '@/lib/theme/theme-config'
import { cn } from '@/lib/utils'

export function ThemePicker() {
  const { theme, setTheme } = useTheme()
  const all = getAllThemes()

  return (
    <section className="apex-card p-5">
      <h3 className="font-syne text-base font-semibold text-text-primary mb-1">Tema do aplicativo</h3>
      <p className="text-xs text-text-muted mb-4">
        Escolha o nível de claridade do app. Sincroniza entre seus dispositivos.
      </p>

      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
        {all.map((t) => {
          const isActive = t.key === theme
          const isDisabled = t.disabledInPhase1
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => { if (!isDisabled) setTheme(t.key) }}
              disabled={isDisabled}
              className={cn(
                'group relative aspect-[3/4] rounded-xl overflow-hidden border transition-all',
                isActive
                  ? 'border-brand-primary ring-2 ring-brand-primary/30'
                  : 'border-[var(--color-border)] hover:border-[var(--color-border-mid)]',
                isDisabled && 'opacity-40 cursor-not-allowed',
              )}
              style={{ backgroundColor: t.swatch }}
              aria-pressed={isActive}
              aria-label={t.label}
            >
              <div className="absolute inset-0 p-2.5 flex flex-col justify-end">
                <div
                  className={cn(
                    'rounded-md p-1.5 mb-1',
                    t.family === 'dark' ? 'bg-[var(--material-active)]' : 'bg-black/[0.05]',
                  )}
                >
                  <div
                    className={cn(
                      'h-1 w-2/3 rounded-full mb-1',
                      t.family === 'dark' ? 'bg-white/40' : 'bg-black/40',
                    )}
                  />
                  <div
                    className={cn(
                      'h-1 w-1/2 rounded-full',
                      t.family === 'dark' ? 'bg-white/20' : 'bg-black/20',
                    )}
                  />
                </div>
                <p
                  className={cn(
                    'text-[10px] font-medium leading-none',
                    t.family === 'dark' ? 'text-white/85' : 'text-black/85',
                  )}
                >
                  {t.label}
                </p>
              </div>

              {isActive && (
                <span className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-brand-primary text-white">
                  <Check size={12} strokeWidth={3} />
                </span>
              )}

              {isDisabled && (
                <span className="absolute top-1.5 left-1.5 rounded-full bg-black/60 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-white/90">
                  Bloqueado
                </span>
              )}
            </button>
          )
        })}
      </div>
    </section>
  )
}
