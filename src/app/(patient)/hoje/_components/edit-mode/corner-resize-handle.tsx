'use client'

import { useEffect, useRef } from 'react'
import { GripVertical } from 'lucide-react'
import type { CockpitSlotId } from '@/lib/cockpit/edit-mode'
import { useEditMode } from './edit-mode-provider'

interface Props {
  panelId: CockpitSlotId
  currentColSpan: number
  currentRowSpan: number
}

/**
 * Resize handle corner BR — desktop power-user feature.
 * Arrasta o canto SE pra alterar col_span/row_span livremente, snap to grid.
 *
 * Snap: cada 96px de movimento horizontal = +1 col, cada 132px vertical = +1 row
 * (aproximação do gap+cell size; ajusta se grid muda).
 *
 * Não conflita com dnd-kit drag — usa pointer events próprios + stopPropagation.
 * Mobile mantém o tap-cycle (ResizeHandle existente).
 */
export function CornerResizeHandle({ panelId, currentColSpan, currentRowSpan }: Props) {
  const { isEditMode, applyManualResize } = useEditMode()
  const dragRef = useRef<{
    startX: number
    startY: number
    startCol: number
    startRow: number
  } | null>(null)

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current) return
    e.preventDefault()
    const { startX, startY, startCol, startRow } = dragRef.current
    const dx = e.clientX - startX
    const dy = e.clientY - startY
    // 1 col ≈ container_width / 12. Aproximação: 96px ≈ 1 col em layout 1152px.
    // Pra responsivo, idealmente medir o grid real. Simplicidade: usa 96/132.
    const deltaCol = Math.round(dx / 96)
    const deltaRow = Math.round(dy / 132)
    const newCol = Math.max(3, Math.min(12, startCol + deltaCol))
    const newRow = Math.max(1, Math.min(3, startRow + deltaRow))
    if (newCol !== currentColSpan || newRow !== currentRowSpan) {
      applyManualResize(panelId, newCol, newRow)
    }
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault()
    dragRef.current = null
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    document.body.style.cursor = ''
    document.body.style.userSelect = ''
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation()
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startCol: currentColSpan,
      startRow: currentRowSpan,
    }
    document.body.style.cursor = 'nwse-resize'
    document.body.style.userSelect = 'none'
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    let nextCol = currentColSpan
    let nextRow = currentRowSpan
    if (e.key === 'ArrowLeft') nextCol -= 1
    else if (e.key === 'ArrowRight') nextCol += 1
    else if (e.key === 'ArrowUp') nextRow -= 1
    else if (e.key === 'ArrowDown') nextRow += 1
    else return
    e.preventDefault()
    e.stopPropagation()
    applyManualResize(panelId, nextCol, nextRow)
  }

  // Cleanup
  useEffect(() => {
    return () => {
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
  }, [])

  if (!isEditMode) return null

  return (
    <button
      type="button"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
      aria-label={`Redimensionar painel (atual: ${currentColSpan} col × ${currentRowSpan} row)`}
      title="Arraste ou use as setas para redimensionar"
      className="
        absolute bottom-0 right-0 z-20
        h-6 w-6 rounded-bl-[10px]
        flex items-end justify-end p-0.5
        cursor-nwse-resize
        hidden md:flex
        opacity-60 hover:opacity-100 transition-opacity
        text-brand-primary
      "
      style={{
        // Triangular hint
        background:
          'linear-gradient(135deg, transparent 50%, rgba(212, 245, 106, 0.35) 50%)',
      }}
    >
      <GripVertical className="size-3 rotate-45" strokeWidth={2.5} />
    </button>
  )
}
