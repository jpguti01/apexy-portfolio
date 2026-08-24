'use client'

import { useState, useCallback, useRef, type ReactNode } from 'react'
import { useHaptic } from '@/lib/patient/_hooks/use-haptic'

interface RenderState {
  value: number
  increment: () => void
  decrement: () => void
  isPending: boolean
}

interface Props {
  value: number
  step?: number
  min?: number
  max?: number
  onChange: (next: number) => Promise<void>
  toastSuccess?: string
  toastError?: string
  debounceMs?: number
  render: (state: RenderState) => ReactNode
}

// Toast bus desacoplado (mesmo padrão do OptimisticToggle).
function emitToast(kind: 'success' | 'error', msg: string) {
  if (typeof window === 'undefined') return
  try {
    window.dispatchEvent(new CustomEvent('apex:toast', { detail: { kind, msg } }))
  } catch {
    /* no-op */
  }
}

/**
 * OptimisticCounter — wrapper pra incrementos atômicos (hidratação +250ml).
 * Debounce 600ms pra batch múltiplos taps em 1 commit network.
 * Apex Excellence Fase 2A.0/16.
 */
export function OptimisticCounter({
  value: initial,
  step = 1,
  min,
  max,
  onChange,
  toastSuccess,
  toastError,
  debounceMs = 600,
  render,
}: Props) {
  const [value, setValue] = useState(initial)
  const [isPending, setIsPending] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastCommittedRef = useRef<number>(initial)
  const haptic = useHaptic()

  const flush = useCallback(
    async (next: number) => {
      if (next === lastCommittedRef.current) return
      setIsPending(true)
      const prevCommitted = lastCommittedRef.current
      lastCommittedRef.current = next
      try {
        await onChange(next)
        haptic.success()
        if (toastSuccess) emitToast('success', toastSuccess)
      } catch (err) {
        setValue(prevCommitted)
        lastCommittedRef.current = prevCommitted
        haptic.error()
        if (toastError) emitToast('error', toastError)
        console.error('[OptimisticCounter]', err)
      } finally {
        setIsPending(false)
      }
    },
    [onChange, toastSuccess, toastError, haptic]
  )

  const schedule = useCallback(
    (next: number) => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
      debounceRef.current = setTimeout(() => {
        debounceRef.current = null
        flush(next)
      }, debounceMs)
    },
    [debounceMs, flush]
  )

  const increment = useCallback(() => {
    setValue((prev) => {
      const next = max !== undefined ? Math.min(prev + step, max) : prev + step
      if (next !== prev) {
        haptic.light()
        schedule(next)
      }
      return next
    })
  }, [step, max, haptic, schedule])

  const decrement = useCallback(() => {
    setValue((prev) => {
      const next = min !== undefined ? Math.max(prev - step, min) : prev - step
      if (next !== prev) {
        haptic.light()
        schedule(next)
      }
      return next
    })
  }, [step, min, haptic, schedule])

  return <>{render({ value, increment, decrement, isPending })}</>
}
