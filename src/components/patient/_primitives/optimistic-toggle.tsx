'use client'

import { useState, useCallback, type ReactNode } from 'react'
import { useHaptic } from '@/lib/patient/_hooks/use-haptic'

// Toast bus desacoplado — emite CustomEvent('apex:toast'); qualquer provider
// pode escutar (sonner-wrapper, ToastProvider custom, etc) sem acoplar deps.
// Tests interceptam via window.addEventListener ou mock direto.
function emitToast(kind: 'success' | 'error', msg: string) {
  if (typeof window === 'undefined') return
  try {
    window.dispatchEvent(new CustomEvent('apex:toast', { detail: { kind, msg } }))
  } catch {
    /* no-op */
  }
}

interface RenderState {
  value: boolean
  isPending: boolean
  toggle: () => Promise<void>
}

interface Props {
  value: boolean
  onToggle: (next: boolean) => Promise<void>
  toastSuccess?: string
  toastError?: string
  render: (state: RenderState) => ReactNode
}

/**
 * OptimisticToggle — wrapper optimistic UI pra ações booleanas.
 * Apex Excellence Fase 2A.0/16.
 *
 * Uso:
 * ```tsx
 * <OptimisticToggle
 *   value={done}
 *   onToggle={async (next) => upsert(next)}
 *   render={({ value, toggle }) => <button onClick={toggle}>{value ? '✓' : 'Marcar'}</button>}
 * />
 * ```
 */
export function OptimisticToggle({
  value: initial,
  onToggle,
  toastSuccess,
  toastError,
  render,
}: Props) {
  const [value, setValue] = useState(initial)
  const [isPending, setIsPending] = useState(false)
  const haptic = useHaptic()

  const toggle = useCallback(async () => {
    const prev = value
    const next = !value
    setValue(next)
    setIsPending(true)
    haptic.success()
    try {
      await onToggle(next)
      if (toastSuccess) emitToast('success', toastSuccess)
    } catch (err) {
      setValue(prev)
      haptic.error()
      if (toastError) emitToast('error', toastError)
      console.error('[OptimisticToggle]', err)
    } finally {
      setIsPending(false)
    }
  }, [value, onToggle, toastSuccess, toastError, haptic])

  return <>{render({ value, isPending, toggle })}</>
}
