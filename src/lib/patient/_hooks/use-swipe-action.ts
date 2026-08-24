'use client'

import { useCallback, useRef, useState } from 'react'
import { useHaptic } from './use-haptic'

type SwipeState = 'idle' | 'swiping-left' | 'swiping-right' | 'completing'

interface Options {
  onLeftSwipe?: () => void
  onRightSwipe?: () => void
  threshold?: number
  hapticOnTrigger?: boolean
}

/**
 * useSwipeAction — swipe-to-complete em lista (refeição, exercício, hábito).
 * Apex Excellence Fase 2A.0/16.
 *
 * Uso:
 * ```tsx
 * const { bind, swipeState } = useSwipeAction({ onLeftSwipe: markDone, onRightSwipe: skip })
 * <div {...bind()} className="touch-pan-y">
 *   {swipeState === 'swiping-left' && <CompleteOverlay />}
 *   ...
 * </div>
 * ```
 */
export function useSwipeAction({
  onLeftSwipe,
  onRightSwipe,
  threshold = 80,
  hapticOnTrigger = true,
}: Options) {
  const [swipeState, setSwipeState] = useState<SwipeState>('idle')
  const startXRef = useRef<number | null>(null)
  const haptic = useHaptic()

  const bind = useCallback(
    () => ({
      onPointerDown: (e: React.PointerEvent) => {
        startXRef.current = e.clientX
        try {
          e.currentTarget.setPointerCapture(e.pointerId)
        } catch {
          // jsdom no-op
        }
      },
      onPointerMove: (e: React.PointerEvent) => {
        if (startXRef.current === null) return
        const dx = e.clientX - startXRef.current
        if (Math.abs(dx) < 12) {
          setSwipeState('idle')
          return
        }
        setSwipeState(dx < 0 ? 'swiping-left' : 'swiping-right')
      },
      onPointerUp: (e: React.PointerEvent) => {
        if (startXRef.current === null) return
        const dx = e.clientX - startXRef.current
        startXRef.current = null
        try {
          e.currentTarget.releasePointerCapture(e.pointerId)
        } catch {
          // jsdom no-op
        }
        if (Math.abs(dx) >= threshold) {
          setSwipeState('completing')
          if (hapticOnTrigger) haptic.success()
          if (dx < 0 && onLeftSwipe) onLeftSwipe()
          else if (dx > 0 && onRightSwipe) onRightSwipe()
          setTimeout(() => setSwipeState('idle'), 300)
        } else {
          setSwipeState('idle')
        }
      },
      onPointerCancel: () => {
        startXRef.current = null
        setSwipeState('idle')
      },
    }),
    [onLeftSwipe, onRightSwipe, threshold, hapticOnTrigger, haptic]
  )

  return { bind, swipeState }
}
