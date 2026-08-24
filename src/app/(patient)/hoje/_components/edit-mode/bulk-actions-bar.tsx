'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { X, EyeOff } from 'lucide-react'
import { useEditMode } from './edit-mode-provider'

/**
 * Bulk actions floating bar — aparece quando user multi-select (Shift+Click).
 * Posicionada bottom-center pra não conflitar com pill superior.
 */
export function BulkActionsBar() {
  const { isEditMode, selectedIds, clearSelection, hideSelected } = useEditMode()

  const count = selectedIds.size
  const visible = isEditMode && count > 0

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 380, damping: 26 }}
          role="toolbar"
          aria-label="Ações em lote"
          className="
            fixed bottom-6 left-1/2 -translate-x-1/2 z-[60]
            flex items-center gap-2
            rounded-full
            bg-black/85
            backdrop-blur-xl
            border border-brand-primary/40
            shadow-2xl shadow-brand-primary/30
            px-3 py-2
          "
        >
          <span className="text-[11px] font-medium text-white px-2">
            {count} selecionado{count > 1 ? 's' : ''}
          </span>

          <div className="h-4 w-px bg-white/20" aria-hidden />

          <button
            onClick={hideSelected}
            className="
              h-7 px-3 rounded-full
              flex items-center gap-1.5
              text-[11px] font-medium
              text-white/90 bg-white/10 hover:bg-white/20
              transition
            "
          >
            <EyeOff className="size-3" strokeWidth={2.5} />
            Esconder
          </button>

          <button
            onClick={clearSelection}
            aria-label="Limpar seleção"
            className="
              h-7 w-7 rounded-full
              flex items-center justify-center
              text-white/60 hover:text-white hover:bg-white/10
              transition
            "
          >
            <X className="size-3.5" strokeWidth={2.5} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
