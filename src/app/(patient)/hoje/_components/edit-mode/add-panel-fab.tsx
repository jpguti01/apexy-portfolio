'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { Plus } from 'lucide-react'
import { useEditMode } from './edit-mode-provider'

interface Props {
  onClick: () => void
}

/**
 * Floating Action Button — opens the LibrarySheet of hidden panels.
 * Only visible in edit mode; pulses gently when there are hidden panels to
 * suggest "tap me to bring stuff back".
 */
export function AddPanelFab({ onClick }: Props) {
  const { isEditMode, layout } = useEditMode()
  const hiddenCount = layout.filter((p) => p.hidden).length

  return (
    <AnimatePresence>
      {isEditMode && (
        <motion.button
          key="add-panel-fab"
          type="button"
          onClick={onClick}
          initial={{ scale: 0, opacity: 0, y: 30 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0, opacity: 0, y: 30 }}
          whileTap={{ scale: 0.92 }}
          transition={{ type: 'spring', stiffness: 380, damping: 22 }}
          aria-label={
            hiddenCount > 0
              ? `Adicionar painel (${hiddenCount} ocultos)`
              : 'Adicionar painel'
          }
          className="
            fixed bottom-6 right-6 sm:bottom-8 sm:right-8 z-50
            h-16 w-16 rounded-full
            bg-gradient-to-br from-brand-primary to-brand-primary-soft-70
            border-2 border-white/30
            shadow-2xl shadow-brand-primary/40
            flex items-center justify-center
            text-black
            focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-primary/40
          "
          style={{ filter: 'drop-shadow(0 0 16px rgb(var(--color-primary-rgb) / 0.35))' }}
        >
          {hiddenCount > 0 && (
            <motion.span
              aria-hidden
              className="absolute inset-0 rounded-full bg-brand-primary/40"
              animate={{ scale: [1, 1.35], opacity: [0.6, 0] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
            />
          )}

          <Plus className="size-7 relative z-10" strokeWidth={3} />

          {hiddenCount > 0 && (
            <span
              aria-hidden
              className="
                absolute -top-1 -right-1 z-20
                h-6 min-w-[1.5rem] px-1.5 rounded-full
                bg-rose-600 text-white text-[11px] font-bold
                border-2 border-[#1a1a1f]
                flex items-center justify-center
              "
            >
              {hiddenCount}
            </span>
          )}
        </motion.button>
      )}
    </AnimatePresence>
  )
}
