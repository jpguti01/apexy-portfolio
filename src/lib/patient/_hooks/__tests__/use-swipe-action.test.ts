import { renderHook, act } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { useSwipeAction } from '../use-swipe-action'

describe('useSwipeAction', () => {
  it('expõe bind + swipeState idle inicial', () => {
    const { result } = renderHook(() => useSwipeAction({ onLeftSwipe: vi.fn() }))
    expect(typeof result.current.bind).toBe('function')
    expect(result.current.swipeState).toBe('idle')
  })

  it('dispara onLeftSwipe quando swipe left > threshold', () => {
    const onLeftSwipe = vi.fn()
    const { result } = renderHook(() => useSwipeAction({ onLeftSwipe, threshold: 80 }))
    const handlers = result.current.bind()
    act(() => handlers.onPointerDown({ clientX: 200, clientY: 0, pointerId: 1, currentTarget: { setPointerCapture: vi.fn(), releasePointerCapture: vi.fn() } } as unknown as React.PointerEvent))
    act(() => handlers.onPointerMove({ clientX: 50, clientY: 0 } as unknown as React.PointerEvent))
    act(() => handlers.onPointerUp({ clientX: 50, pointerId: 1, currentTarget: { releasePointerCapture: vi.fn() } } as unknown as React.PointerEvent))
    expect(onLeftSwipe).toHaveBeenCalledOnce()
  })

  it('dispara onRightSwipe quando swipe right > threshold', () => {
    const onRightSwipe = vi.fn()
    const { result } = renderHook(() => useSwipeAction({ onRightSwipe, threshold: 80 }))
    const handlers = result.current.bind()
    act(() => handlers.onPointerDown({ clientX: 50, clientY: 0, pointerId: 1, currentTarget: { setPointerCapture: vi.fn(), releasePointerCapture: vi.fn() } } as unknown as React.PointerEvent))
    act(() => handlers.onPointerMove({ clientX: 200, clientY: 0 } as unknown as React.PointerEvent))
    act(() => handlers.onPointerUp({ clientX: 200, pointerId: 1, currentTarget: { releasePointerCapture: vi.fn() } } as unknown as React.PointerEvent))
    expect(onRightSwipe).toHaveBeenCalledOnce()
  })

  it('NÃO dispara se swipe < threshold', () => {
    const onLeftSwipe = vi.fn()
    const { result } = renderHook(() => useSwipeAction({ onLeftSwipe, threshold: 80 }))
    const handlers = result.current.bind()
    act(() => handlers.onPointerDown({ clientX: 100, clientY: 0, pointerId: 1, currentTarget: { setPointerCapture: vi.fn(), releasePointerCapture: vi.fn() } } as unknown as React.PointerEvent))
    act(() => handlers.onPointerMove({ clientX: 70, clientY: 0 } as unknown as React.PointerEvent))
    act(() => handlers.onPointerUp({ clientX: 70, pointerId: 1, currentTarget: { releasePointerCapture: vi.fn() } } as unknown as React.PointerEvent))
    expect(onLeftSwipe).not.toHaveBeenCalled()
  })
})
