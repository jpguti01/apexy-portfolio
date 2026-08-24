'use client'

import { useDroppable } from '@dnd-kit/core'
import { motion } from 'framer-motion'
import { useEditMode } from './edit-mode-provider'

interface Props {
  row: number
  col: number
}

/**
 * Célula droppable invisível na grid durante edit mode.
 * Quando user arrasta um card sobre ela, fica destacada (snap zone).
 * On drop, EditModeProvider seta col_start/row_start do panel.
 *
 * id format: cell-r{row}-c{col} (1-indexed, CSS grid convention)
 */
export function DroppableCell({ row, col }: Props) {
  const { activeDragId } = useEditMode()
  const id = `cell-r${row}-c${col}`

  const { setNodeRef, isOver } = useDroppable({
    id,
    data: { row, col, type: 'empty-cell' },
  })

  const isDragging = activeDragId !== null

  return (
    <div
      ref={setNodeRef}
      data-cell={id}
      data-empty="true"
      style={{
        gridColumn: `${col} / span 1`,
        gridRow: `${row} / span 1`,
      }}
      className="relative"
    >
      {isDragging && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{
            opacity: isOver ? 1 : 0.35,
            scale: isOver ? 1.05 : 1,
          }}
          transition={{ duration: 0.15 }}
          className={[
            'relative h-full w-full rounded-[10px]',
            'border-2 border-dashed',
            isOver
              ? 'border-brand-primary bg-brand-primary/15 shadow-lg shadow-brand-primary/40'
              : 'border-brand-primary/30',
          ].join(' ')}
        >
          {isOver && (
            <>
              {/* Pulsing ring quando hover — feedback "vai cair aqui" */}
              <motion.span
                className="absolute inset-0 rounded-[10px] border-2 border-brand-primary pointer-events-none"
                animate={{
                  opacity: [0.8, 0, 0.8],
                  scale: [1, 1.08, 1],
                }}
                transition={{
                  duration: 1.2,
                  repeat: Infinity,
                  ease: 'easeOut',
                }}
              />
              {/* Centro: pequeno indicador "+ aqui" */}
              <span
                className="absolute inset-0 flex items-center justify-center text-brand-primary/70 text-xs font-mono font-semibold uppercase tracking-wider pointer-events-none"
                aria-hidden="true"
              >
                soltar aqui
              </span>
            </>
          )}
        </motion.div>
      )}
    </div>
  )
}
