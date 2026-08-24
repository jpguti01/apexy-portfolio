'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useMemo } from 'react'
import type { CockpitSlotId } from '@/lib/cockpit/edit-mode'
import { useEditMode } from './edit-mode-provider'
import { RemoveBadge } from './remove-badge'
import { DragHandle } from './drag-handle'
import { ResizeHandle } from './resize-handle'
import { CornerResizeHandle } from './corner-resize-handle'

interface Props {
  panelId: CockpitSlotId
  children: React.ReactNode
  label: string
  /** Tamanho atual em colunas — se omitido, default 6. */
  currentSize?: number
  /** Row span atual — pra resize drag bounds. */
  currentRowSpan?: number
  /** Se true, esconde resize handle (specimen pinned não muda tamanho). */
  fixedSize?: boolean
}

/**
 * Edit-mode panel wrapper — estilo PROFISSIONAL (Notion/Linear-like).
 *
 * Diferenças vs versão iPhone anterior:
 *   - Jiggle removido (estava distorcendo visual). Substituído por border
 *     dashed lime sutil + glow no hover.
 *   - Drag NÃO mais é do card inteiro — apenas via DragHandle pill no top.
 *     Evita ambiguidade "será que toquei no botão ou no drag?".
 *   - ResizeHandle bottom-right pra cycle de sizes (S/M/L/XL).
 *   - Conteúdo permanece visível e nítido (sem rotation/scale distorção).
 *   - Card mantém estrutura visual original — user reconhece imediatamente.
 *
 * View mode: render bare children, zero overhead.
 */
export function DraggablePanel({ panelId, children, label, currentSize, currentRowSpan, fixedSize }: Props) {
  const { isEditMode, activeDragId, selectedIds, toggleSelect } = useEditMode()
  const isSelected = selectedIds.has(panelId)
  const reduceMotion = useReducedMotion()

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: panelId,
    disabled: !isEditMode,
  })

  const style: React.CSSProperties = useMemo(
    () => ({
      transform: CSS.Transform.toString(transform),
      transition,
      zIndex: isDragging ? 50 : undefined,
    }),
    [transform, transition, isDragging],
  )

  // View mode: render direto, sem overhead.
  if (!isEditMode) {
    return <>{children}</>
  }

  const isOtherDragging = activeDragId !== null && activeDragId !== panelId
  const size = currentSize ?? 6
  const rowSize = currentRowSpan ?? 1

  // Shift+Click pra multi-select (bulk actions)
  const handleClickWithShift = (e: React.MouseEvent) => {
    if (!isEditMode) return
    if (e.shiftKey && !fixedSize) {
      e.preventDefault()
      e.stopPropagation()
      toggleSelect(panelId)
    }
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClickCapture={handleClickWithShift}
      className="relative h-full w-full"
      data-panel-id={panelId}
      data-dragging={isDragging ? 'true' : 'false'}
      data-selected={isSelected ? 'true' : 'false'}
    >
      <motion.div
        animate={{
          opacity: isOtherDragging ? 0.55 : 1,
          scale: isDragging ? 1.025 : 1,
        }}
        transition={
          reduceMotion
            ? { duration: 0 }
            : { type: 'spring', stiffness: 380, damping: 26 }
        }
        className={[
          'relative h-full w-full rounded-[14px]',
          'border-2 transition-colors duration-200',
          isSelected
            ? 'border-solid border-brand-primary shadow-lg shadow-brand-primary/30 ring-4 ring-brand-primary/15'
            : isDragging
              ? 'border-dashed border-brand-primary shadow-2xl shadow-brand-primary/40'
              : 'border-dashed border-brand-primary/40 hover:border-brand-primary/70',
          'bg-black/0',
        ].join(' ')}
      >
        {/* Drag handle no top — pega só aqui pra arrastar */}
        <DragHandle {...attributes} {...listeners} />

        {/* Remove badge top-left */}
        <RemoveBadge panelId={panelId} label={label} />

        {/* Resize handle bottom-right (specimen é pinned, não tem) */}
        {!fixedSize && <ResizeHandle panelId={panelId} currentSize={size} />}

        {/* Corner resize (desktop only — drag pra free resize) */}
        {!fixedSize && (
          <CornerResizeHandle
            panelId={panelId}
            currentColSpan={size}
            currentRowSpan={rowSize}
          />
        )}

        {/* Conteúdo — visível mas com pointer-events-none pra não disparar
            handlers internos durante edit. */}
        <div className="pointer-events-none select-none h-full">
          {children}
        </div>
      </motion.div>
    </div>
  )
}
