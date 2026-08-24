'use client'

import { motion } from 'framer-motion'
import { Maximize2 } from 'lucide-react'
import type { CockpitSlotId } from '@/lib/cockpit/edit-mode'
import { useEditMode } from './edit-mode-provider'

const SIZE_LABEL: Record<number, string> = {
  3: 'S',
  6: 'M',
  8: 'L',
  12: 'XL',
}

interface Props {
  panelId: CockpitSlotId
  currentSize: number
}

/**
 * Resize handle estilo profissional — bottom-right do card durante edit.
 * Tap cycle entre 4 sizes pré-definidos (S=3 / M=6 / L=8 / XL=12 cols).
 * Badge "M" mostra size atual; ícone Maximize indica "clica pra mudar".
 */
export function ResizeHandle({ panelId, currentSize }: Props) {
  const { isEditMode, cyclePanelSize } = useEditMode()

  if (!isEditMode) return null

  const label = SIZE_LABEL[currentSize] ?? '?'

  return (
    <motion.button
      type="button"
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0, opacity: 0 }}
      whileTap={{ scale: 0.86 }}
      transition={{ type: 'spring', stiffness: 500, damping: 22 }}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation()
        cyclePanelSize(panelId)
      }}
      aria-label={`Redimensionar painel (atual: ${label})`}
      title={`Tamanho ${label} — toque pra trocar`}
      className="
        absolute -bottom-2 -right-2 z-30
        h-7 min-w-7 px-1.5 rounded-full
        bg-black border-2 border-brand-primary
        shadow-lg shadow-brand-primary/30
        flex items-center gap-1
        text-[10px] font-mono font-bold text-brand-primary
        focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/50
      "
    >
      <Maximize2 className="size-3" strokeWidth={2.5} />
      <span className="tabular-nums">{label}</span>
    </motion.button>
  )
}
