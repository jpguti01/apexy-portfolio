'use client'

import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'

/**
 * Hook que dispara `router.prefetch(href)` após debounce no `pointerenter`.
 * Cancela se `pointerleave` antes do debounce ou se component desmontar.
 *
 * Apex Excellence Foundation PR 14/16. Aplicar via spread:
 * ```tsx
 * const prefetchProps = useHoverPrefetch(item.href)
 * <Link href={item.href} {...prefetchProps}>...</Link>
 * ```
 */
export function useHoverPrefetch(href: string, debounceMs = 80) {
  const router = useRouter()
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }
  }, [])

  function clearPending() {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }

  function prefetchSoon(delay = debounceMs) {
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      router.prefetch(href)
      timerRef.current = null
    }, delay)
  }

  function onPointerEnter() {
    prefetchSoon()
  }

  function onPointerLeave() {
    clearPending()
  }

  function onFocus() {
    prefetchSoon(0)
  }

  function onTouchStart() {
    prefetchSoon(0)
  }

  return { onPointerEnter, onPointerLeave, onFocus, onTouchStart }
}
