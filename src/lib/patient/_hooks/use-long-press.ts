'use client'

import { useCallback, useRef } from 'react'
import { useHaptic } from './use-haptic'

interface Options {
  onLongPress: () => void
  duration?: number
  hapticOnTrigger?: boolean
}

/**
 * useLongPress — long-press com haptic. Cancela em pointerup/leave OU
 * movimento > 10px do ponto inicial. Apex Excellence Fase 2A.0/16.
 *
 * Uso:
 * ```tsx
 * const { bind } = useLongPress({ onLongPress: openMenu })
 * <button {...bind()}>Card</button>
 * ```
 */
export function useLongPress({
  onLongPress,
  duration = 500,
  hapticOnTrigger = true,
}: Options) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const startRef = useRef<{ x: number; y: number } | null>(null)
  const haptic = useHaptic()

  const cancel = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    startRef.current = null
  }, [])

  const bind = useCallback(
    () => ({
      onPointerDown: (e: React.PointerEvent) => {
        startRef.current = { x: e.clientX, y: e.clientY }
        timerRef.current = setTimeout(() => {
          if (hapticOnTrigger) haptic.medium()
          onLongPress()
          timerRef.current = null
        }, duration)
      },
      onPointerUp: () => cancel(),
      onPointerLeave: () => cancel(),
      onPointerMove: (e: React.PointerEvent) => {
        if (!startRef.current || !timerRef.current) return
        const dx = e.clientX - startRef.current.x
        const dy = e.clientY - startRef.current.y
        if (Math.sqrt(dx * dx + dy * dy) > 10) cancel()
      },
    }),
    [cancel, duration, hapticOnTrigger, haptic, onLongPress]
  )

  return { bind }
}
