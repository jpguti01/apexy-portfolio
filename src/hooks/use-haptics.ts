'use client'

import { useCallback, useMemo } from 'react'

/**
 * Tiny haptics wrapper. Uses navigator.vibrate where available (Android
 * Chrome, some PWAs), no-ops elsewhere. iOS Safari ignores it silently —
 * that's by design (Apple's haptics API is private).
 *
 * Intentionally not throttled; callers should keep cadence reasonable.
 */
export function useHaptics() {
  const canVibrate = useMemo(
    () =>
      typeof navigator !== 'undefined' &&
      typeof (navigator as Navigator & { vibrate?: unknown }).vibrate === 'function',
    [],
  )

  const vibrate = useCallback(
    (pattern: number | number[]) => {
      if (!canVibrate) return
      try {
        navigator.vibrate(pattern)
      } catch {
        /* no-op */
      }
    },
    [canVibrate],
  )

  const light = useCallback(() => vibrate(10), [vibrate])
  const medium = useCallback(() => vibrate(30), [vibrate])
  const heavy = useCallback(() => vibrate(50), [vibrate])
  const success = useCallback(() => vibrate([15, 40, 15]), [vibrate])
  const error = useCallback(() => vibrate([50, 80, 50]), [vibrate])

  return { vibrate, light, medium, heavy, success, error, isSupported: canVibrate }
}
