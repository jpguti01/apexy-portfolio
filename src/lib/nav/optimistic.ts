'use client'

import { useCallback, useRef, useState } from 'react'
import { toast as sonnerToast } from 'sonner'

interface Options<S, I> {
  initial: S
  reducer: (state: S, input: I) => S
  action: (input: I) => Promise<void>
  toast?: { success?: string; error?: string }
}

/**
 * Hook pra ações com optimistic UI: aplica reducer imediato, executa action,
 * rollback ao state anterior se action lançar. Toast opcional via Sonner.
 *
 * Apex Excellence Foundation PR 14/16.
 *
 * ```tsx
 * const { optimisticState, dispatch } = useOptimisticAction({
 *   initial: data,
 *   reducer: (s, weight) => ({ ...s, weight }),
 *   action: (weight) => fetch('/api/weight', { method: 'POST', body: JSON.stringify({ weight }) }),
 *   toast: { success: 'Peso registrado', error: 'Não foi salvar' },
 * })
 * ```
 */
export function useOptimisticAction<S, I>(opts: Options<S, I>) {
  const [optimisticState, setState] = useState<S>(opts.initial)
  // Ref pra preservar último estado consolidado pra rollback em concurrent dispatches
  const stateRef = useRef<S>(opts.initial)

  const dispatch = useCallback(
    async (input: I) => {
      const prev = stateRef.current
      const next = opts.reducer(prev, input)
      stateRef.current = next
      setState(next)
      try {
        await opts.action(input)
        if (opts.toast?.success) sonnerToast.success(opts.toast.success)
      } catch (err) {
        stateRef.current = prev
        setState(prev)
        if (opts.toast?.error) sonnerToast.error(opts.toast.error)
        throw err
      }
    },
    [opts]
  )

  return { optimisticState, dispatch }
}
