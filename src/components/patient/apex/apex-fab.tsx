'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { Sparkles, X } from 'lucide-react'
import { ApexDrawer } from './apex-drawer'
import { useApexEvents } from '@/components/apex-proactive/hooks/use-apex-events'
import { cn } from '@/lib/utils'

const HIDDEN_ROUTES = [
  '/suporte',
  '/onboarding',
  '/login',
  '/hoje',
  '/catalogo',
  '/treino',
  '/plano-profissional',
  '/especialistas',
  '/nutricionistas',
]

export function ApexFab() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [hasBeenOpened, setHasBeenOpened] = useState(false)
  const { unreadCount } = useApexEvents()

  useEffect(() => {
    try {
      setHasBeenOpened(localStorage.getItem('apex.opened') === '1')
    } catch {}
  }, [])

  useEffect(() => {
    if (open && !hasBeenOpened) {
      setHasBeenOpened(true)
      try { localStorage.setItem('apex.opened', '1') } catch {}
    }
  }, [open, hasBeenOpened])

  useEffect(() => {
    function handleOpenWithMessage() {
      setOpen(true)
    }
    window.addEventListener('apex:open-with-message', handleOpenWithMessage)
    return () => window.removeEventListener('apex:open-with-message', handleOpenWithMessage)
  }, [])

  const hidden = HIDDEN_ROUTES.some((r) => pathname?.startsWith(r))
  if (hidden) return null

  return (
    <>
      {/* Wrapper relativo: badge fica SIBLING do button pra não ser
          clipped pelo overflow-hidden interno (que protege a ripple). */}
      <div
        className={cn(
          'fixed z-[60]',
          'md:right-6 md:bottom-6',
          'right-4',
        )}
        style={{ bottom: 'max(5.5rem, calc(env(safe-area-inset-bottom) + 5.5rem))' }}
      >
        <motion.button
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? 'Fechar Apex' : 'Abrir Apex'}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 380, damping: 22, delay: 0.3 }}
          whileTap={{ scale: 0.92 }}
          className="relative h-[52px] w-[52px] overflow-hidden rounded-[18px] material-bar flex items-center justify-center"
        >
          {!hasBeenOpened && !open && (
            <motion.span
              className="absolute inset-0 rounded-[19px] bg-brand-primary"
              animate={{ scale: [1, 1.35, 1.35], opacity: [0.22, 0, 0] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeOut' }}
            />
          )}
          <span className="absolute inset-1 rounded-[14px] border border-[var(--color-hairline)] bg-[var(--material-control)]" />
          <AnimatePresence mode="wait" initial={false}>
            {open ? (
              <motion.div
                key="close"
                initial={{ rotate: -90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: 90, opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="relative z-10"
              >
                <X size={22} className="text-text-primary" strokeWidth={2.5} />
              </motion.div>
            ) : (
              <motion.div
                key="open"
                initial={{ rotate: 90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: -90, opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="relative z-10"
              >
                <Sparkles size={22} className="text-brand-primary" strokeWidth={2.25} />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.button>

        {/* Badge FORA do button (sibling) — não sofre clip do overflow-hidden,
            sobe e sai do canto pra ficar 100% visível. */}
        {unreadCount > 0 && !open && (
          <span
            className="pointer-events-none absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[11px] font-bold text-white ring-2 ring-[var(--color-bg)] shadow-lg"
            aria-label={`${unreadCount} ${unreadCount === 1 ? 'notificação' : 'notificações'}`}
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </div>

      <ApexDrawer open={open} onClose={() => setOpen(false)} />
    </>
  )
}
