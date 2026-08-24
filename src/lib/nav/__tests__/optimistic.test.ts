import { renderHook, act } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useOptimisticAction } from '../optimistic'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

describe('useOptimisticAction', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it('aplica reducer imediato + executa action; mantém em sucesso', async () => {
    const action = vi.fn().mockResolvedValue(undefined)
    const { result } = renderHook(() =>
      useOptimisticAction({
        initial: { count: 0 },
        reducer: (s, n: number) => ({ count: s.count + n }),
        action,
      })
    )
    await act(async () => { await result.current.dispatch(1) })
    expect(result.current.optimisticState.count).toBe(1)
    expect(action).toHaveBeenCalledWith(1)
  })

  it('rollback ao initial em erro', async () => {
    const action = vi.fn().mockRejectedValue(new Error('boom'))
    const { result } = renderHook(() =>
      useOptimisticAction({
        initial: { count: 0 },
        reducer: (s, n: number) => ({ count: s.count + n }),
        action,
      })
    )
    await act(async () => { await result.current.dispatch(1).catch(() => {}) })
    expect(result.current.optimisticState.count).toBe(0)
  })

  it('toast success em sucesso quando configurado', async () => {
    const { toast } = await import('sonner')
    const { result } = renderHook(() =>
      useOptimisticAction({
        initial: { v: 0 },
        reducer: (s) => s,
        action: async () => undefined,
        toast: { success: 'Salvo', error: 'Não foi' },
      })
    )
    await act(async () => { await result.current.dispatch(1) })
    expect(toast.success).toHaveBeenCalledWith('Salvo')
  })

  it('toast error em erro quando configurado', async () => {
    const { toast } = await import('sonner')
    const { result } = renderHook(() =>
      useOptimisticAction({
        initial: { v: 0 },
        reducer: (s) => s,
        action: async () => { throw new Error('x') },
        toast: { success: 'OK', error: 'Não foi' },
      })
    )
    await act(async () => { await result.current.dispatch(1).catch(() => {}) })
    expect(toast.error).toHaveBeenCalledWith('Não foi')
  })

  it('múltiplos dispatches acumulam state', async () => {
    const { result } = renderHook(() =>
      useOptimisticAction({
        initial: { n: 0 },
        reducer: (s, delta: number) => ({ n: s.n + delta }),
        action: async () => undefined,
      })
    )
    await act(async () => { await result.current.dispatch(1) })
    await act(async () => { await result.current.dispatch(2) })
    expect(result.current.optimisticState.n).toBe(3)
  })
})
