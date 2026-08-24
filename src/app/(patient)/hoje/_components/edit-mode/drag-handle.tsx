'use client'

import { GripHorizontal } from 'lucide-react'
import { forwardRef } from 'react'

/**
 * Drag handle profissional — pill top-center do card durante edit.
 * Apenas esse handle é grabbable (não o card inteiro), evitando UX confusa
 * onde tap "errado" inicia drag.
 *
 * forwardRef + spread props pra dnd-kit attachar listeners (PointerDown, etc).
 */
export const DragHandle = forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  function DragHandle(props, ref) {
    return (
      <div
        ref={ref}
        {...props}
        aria-label="Arrastar painel"
        title="Arrastar"
        className="
          absolute -top-2.5 left-1/2 -translate-x-1/2 z-30
          h-6 px-2 rounded-full
          bg-black border-2 border-brand-primary
          shadow-md shadow-brand-primary/30
          flex items-center gap-1
          text-brand-primary
          cursor-grab active:cursor-grabbing
          touch-none select-none
        "
      >
        <GripHorizontal className="size-3.5" strokeWidth={2.5} />
      </div>
    )
  }
)
