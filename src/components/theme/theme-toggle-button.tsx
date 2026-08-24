'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, Moon, Sun } from 'lucide-react'
import { useTheme } from './use-theme'
import { THEME_CONFIG, getEnabledThemes } from '@/lib/theme/theme-config'
import { cn } from '@/lib/utils'

interface Props {
  variant?: 'quiet' | 'ghost'
  /** Onde o popover abre. `down` = abaixo (top bars), `up` = acima (rodapé de sidebar). */
  placement?: 'down' | 'up'
  /** Alinhamento horizontal do popover. */
  align?: 'left' | 'right'
  className?: string
}

const POPOVER_WIDTH = 260
const POPOVER_GAP = 8

export function ThemeToggleButton({ variant = 'quiet', placement = 'down', align = 'right', className }: Props) {
  const { theme, setTheme } = useTheme()
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)

  const currentFamily = THEME_CONFIG[theme].family
  const Icon = currentFamily === 'dark' ? Moon : Sun
  const enabled = getEnabledThemes()

  useEffect(() => {
    setMounted(true)
  }, [])

  // Calcula posição do popover relativa à viewport (position: fixed).
  // useLayoutEffect pra sincronizar antes do paint (evita flicker).
  useLayoutEffect(() => {
    if (!open || !buttonRef.current) return
    const rect = buttonRef.current.getBoundingClientRect()
    // Estima altura do popover: header 28px + N items × 44px + padding ~16
    const estimatedHeight = 28 + enabled.length * 44 + 16

    const top =
      placement === 'up'
        ? rect.top - estimatedHeight - POPOVER_GAP
        : rect.bottom + POPOVER_GAP

    const left =
      align === 'left'
        ? rect.left
        : rect.right - POPOVER_WIDTH

    // Garante que não saia da viewport
    const viewportW = window.innerWidth
    const clampedLeft = Math.max(8, Math.min(left, viewportW - POPOVER_WIDTH - 8))
    const clampedTop = Math.max(8, top)

    setPos({ top: clampedTop, left: clampedLeft })
  }, [open, placement, align, enabled.length])

  // Click outside fecha popover (cobre button + popover)
  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      const target = e.target as Node
      if (
        buttonRef.current && !buttonRef.current.contains(target) &&
        popoverRef.current && !popoverRef.current.contains(target)
      ) {
        setOpen(false)
      }
    }
    if (open) window.addEventListener('mousedown', onClickOutside)
    return () => window.removeEventListener('mousedown', onClickOutside)
  }, [open])

  // Esc fecha
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    if (open) window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  // Reposiciona ao redimensionar / scrollar
  useEffect(() => {
    if (!open) return
    function reposition() {
      if (!buttonRef.current) return
      const rect = buttonRef.current.getBoundingClientRect()
      const estimatedHeight = 28 + enabled.length * 44 + 16
      const top =
        placement === 'up'
          ? rect.top - estimatedHeight - POPOVER_GAP
          : rect.bottom + POPOVER_GAP
      const left = align === 'left' ? rect.left : rect.right - POPOVER_WIDTH
      const viewportW = window.innerWidth
      setPos({
        top: Math.max(8, top),
        left: Math.max(8, Math.min(left, viewportW - POPOVER_WIDTH - 8)),
      })
    }
    window.addEventListener('resize', reposition)
    window.addEventListener('scroll', reposition, true)
    return () => {
      window.removeEventListener('resize', reposition)
      window.removeEventListener('scroll', reposition, true)
    }
  }, [open, placement, align, enabled.length])

  const popoverContent = open && mounted && pos
    ? createPortal(
        <AnimatePresence>
          <motion.div
            ref={popoverRef}
            initial={{ opacity: 0, y: placement === 'up' ? 4 : -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: placement === 'up' ? 4 : -4, scale: 0.98 }}
            transition={{ duration: 0.12 }}
            className="material-bar overflow-hidden rounded-2xl p-1 shadow-2xl"
            style={{
              position: 'fixed',
              top: pos.top,
              left: pos.left,
              width: POPOVER_WIDTH,
              zIndex: 9999,
            }}
          >
            <div className="px-3 pt-2 pb-1">
              <p className="text-[10px] uppercase tracking-[0.1em] text-text-muted">Aparência</p>
            </div>
            {enabled.map((t) => {
              const isActive = t.key === theme
              return (
                <button
                  key={t.key}
                  onClick={() => { setTheme(t.key); setOpen(false) }}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors',
                    isActive ? 'bg-[var(--material-active)] text-text-primary' : 'text-text-muted hover:bg-[var(--material-control)] hover:text-text-primary',
                  )}
                >
                  <span
                    className="h-7 w-7 flex-shrink-0 rounded-full border border-[var(--color-border-mid)]"
                    style={{ backgroundColor: t.swatch }}
                    aria-hidden
                  />
                  <span className="flex-1 text-left">{t.label}</span>
                  {isActive && <Check size={14} className="text-brand-primary" />}
                </button>
              )
            })}
          </motion.div>
        </AnimatePresence>,
        document.body,
      )
    : null

  return (
    <div className={cn('relative', className)}>
      <button
        ref={buttonRef}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          variant === 'quiet'
            ? 'apple-quiet-button flex h-9 w-9 items-center justify-center'
            : 'flex h-9 w-9 items-center justify-center rounded-lg text-text-muted hover:bg-[var(--material-control)] hover:text-text-primary transition-colors',
        )}
        aria-label="Trocar aparência"
        aria-expanded={open}
      >
        <Icon size={15} strokeWidth={1.85} />
      </button>
      {popoverContent}
    </div>
  )
}
