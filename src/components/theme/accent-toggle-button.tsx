'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, Palette } from 'lucide-react'
import { useTheme } from './use-theme'
import type { Accent } from '@/lib/theme/types'
import { ACCENTS } from '@/lib/theme/types'
import { cn } from '@/lib/utils'

interface Props {
  variant?: 'quiet' | 'ghost'
  placement?: 'down' | 'up'
  align?: 'left' | 'right'
  className?: string
}

const ACCENT_LABEL: Record<Accent, string> = {
  lime: 'Lime',
  orange: 'Laranja',
  purple: 'Roxo',
  red: 'Vermelho',
}

const ACCENT_SWATCH: Record<Accent, string> = {
  lime: '#d4f56a',
  orange: '#f5874a',
  purple: '#b57cf5',
  red: '#f55a5a',
}

export function AccentToggleButton({ variant = 'quiet', placement = 'down', align = 'right', className }: Props) {
  const { accent, setAccent } = useTheme()
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    if (open) window.addEventListener('mousedown', onClickOutside)
    return () => window.removeEventListener('mousedown', onClickOutside)
  }, [open])

  return (
    <div className={cn('relative', className)} ref={containerRef}>
      <button
        onClick={() => setOpen((v) => !v)}
        className={cn(
          variant === 'quiet'
            ? 'apple-quiet-button flex h-9 w-9 items-center justify-center'
            : 'flex h-9 w-9 items-center justify-center rounded-lg text-text-muted hover:bg-[var(--material-control)] hover:text-text-primary transition-colors',
        )}
        aria-label="Trocar cor de acento"
        aria-expanded={open}
      >
        <span className="relative flex items-center justify-center">
          <Palette size={15} strokeWidth={1.85} />
          {/* Tiny swatch dot indicating the current accent */}
          <span
            className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full border border-[var(--color-bg)]"
            style={{ backgroundColor: ACCENT_SWATCH[accent] }}
            aria-hidden
          />
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.12 }}
            className={cn(
              'material-bar absolute w-[220px] overflow-hidden rounded-2xl p-1 z-50',
              placement === 'up' ? 'bottom-full mb-2' : 'top-full mt-2',
              align === 'left' ? 'left-0' : 'right-0',
            )}
          >
            <div className="px-3 pt-2 pb-1">
              <p className="text-[10px] uppercase tracking-[0.1em] text-text-muted">Acento</p>
            </div>
            {ACCENTS.map((a) => {
              const isActive = a === accent
              return (
                <button
                  key={a}
                  onClick={() => { setAccent(a); setOpen(false) }}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors',
                    isActive ? 'bg-[var(--material-active)] text-text-primary' : 'text-text-muted hover:bg-[var(--material-control)] hover:text-text-primary',
                  )}
                >
                  <span
                    className="h-5 w-5 flex-shrink-0 rounded-full border border-[var(--color-border-mid)]"
                    style={{ backgroundColor: ACCENT_SWATCH[a] }}
                    aria-hidden
                  />
                  <span className="flex-1 text-left">{ACCENT_LABEL[a]}</span>
                  {isActive && <Check size={14} className="text-brand-primary" />}
                </button>
              )
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
