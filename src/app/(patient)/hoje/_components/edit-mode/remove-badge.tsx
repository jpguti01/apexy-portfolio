'use client'

import { motion } from 'framer-motion'
import { Minus } from 'lucide-react'
import { REMOVABLE_SLOTS, type CockpitSlotId } from '@/lib/cockpit/edit-mode'
import { useEditMode } from './edit-mode-provider'

interface Props {
  panelId: CockpitSlotId
  label: string
}

/**
 * iPhone-style minus badge — top-left of each removable card during edit mode.
 * Pinned cards (specimen) render nothing.
 */
export function RemoveBadge({ panelId, label }: Props) {
  const { isEditMode, hidePanel } = useEditMode()

  if (!isEditMode) return null
  if (!REMOVABLE_SLOTS(panelId)) return null

  return (
    <motion.button
      type="button"
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0, opacity: 0 }}
      whileTap={{ scale: 0.82 }}
      transition={{ type: 'spring', stiffness: 500, damping: 22 }}
      onPointerDown={(e) => {
        // Prevent dnd-kit from picking up the click as a drag start
        e.stopPropagation()
      }}
      onClick={(e) => {
        e.stopPropagation()
        hidePanel(panelId)
      }}
      aria-label={`Remover painel ${label}`}
      title={`Remover ${label}`}
      className="
        absolute -top-2 -left-2 z-30
        h-7 w-7 rounded-full
        bg-rose-600 hover:bg-rose-500
        border-2 border-white
        shadow-lg shadow-black/30
        flex items-center justify-center
        text-white
        ring-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-300
      "
    >
      <Minus className="size-4" strokeWidth={3} />
    </motion.button>
  )
}
