'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface RootProps {
  children: ReactNode
  className?: string
}

/**
 * FABStack — orquestrador único pros 3 FABs (Voice/Vision/QuickAdd).
 * Coordena z-index (priority → z-50 + priority*10), auto-hide quando
 * visualViewport indica keyboard aberto.
 *
 * Apex Excellence Fase 2A.0/16 patient primitives.
 *
 * Uso:
 * ```tsx
 * <FABStack>
 *   <FABStackItem priority={3} aria-label="Apex Voice"><VoiceFab /></FABStackItem>
 *   <FABStackItem priority={2} aria-label="Apex Vision"><VisionFab /></FABStackItem>
 *   <FABStackItem priority={1} aria-label="Quick Add"><QuickAddToolbar /></FABStackItem>
 * </FABStack>
 * ```
 */
function FABStackRoot({ children, className }: RootProps) {
  const [keyboardOpen, setKeyboardOpen] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined' || !window.visualViewport) return
    const vv = window.visualViewport
    function onResize() {
      setKeyboardOpen(vv.height < window.innerHeight * 0.6)
    }
    vv.addEventListener('resize', onResize)
    return () => vv.removeEventListener('resize', onResize)
  }, [])

  return (
    <div
      data-fab-stack
      data-keyboard-open={keyboardOpen}
      className={cn(
        'pointer-events-none',
        keyboardOpen && 'opacity-0 transition-opacity',
        className
      )}
    >
      {children}
    </div>
  )
}

interface ItemProps {
  priority: number
  'aria-label': string
  children: ReactNode
  className?: string
}

export function FABStackItem({ priority, 'aria-label': ariaLabel, children, className }: ItemProps) {
  return (
    <div
      data-fab-priority={priority}
      aria-label={ariaLabel}
      className={cn('pointer-events-auto', className)}
      style={{ zIndex: 50 + priority * 10 }}
    >
      {children}
    </div>
  )
}

export const FABStack = FABStackRoot
