'use client'

import { useCallback, useMemo } from 'react'

interface HapticAPI {
  light: () => void
  medium: () => void
  heavy: () => void
  success: () => void
  error: () => void
  selection: () => void
}

function reducedMotionActive(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

function vibrate(pattern: number | number[]): void {
  if (typeof navigator === 'undefined') return
  if (typeof navigator.vibrate !== 'function') return
  if (reducedMotionActive()) return
  navigator.vibrate(pattern)
}

/**
 * useHaptic — wrapper sobre navigator.vibrate. SSR-safe + respeita
 * prefers-reduced-motion (no-op). Apex Excellence Fase 2A.0/16.
 *
 * Uso:
 * ```tsx
 * const haptic = useHaptic()
 * haptic.success()  // 10-30-10
 * ```
 */
export function useHaptic(): HapticAPI {
  const light = useCallback(() => vibrate(10), [])
  const medium = useCallback(() => vibrate(20), [])
  const heavy = useCallback(() => vibrate(40), [])
  const success = useCallback(() => vibrate([10, 30, 10]), [])
  const error = useCallback(() => vibrate([20, 50, 20]), [])
  const selection = useCallback(() => vibrate(5), [])

  return useMemo(
    () => ({ light, medium, heavy, success, error, selection }),
    [light, medium, heavy, success, error, selection]
  )
}
