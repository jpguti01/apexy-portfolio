import { renderHook, act } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useLongPress } from '../use-long-press'

describe('useLongPress', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('dispara onLongPress após duration', () => {
    const onLongPress = vi.fn()
    const { result } = renderHook(() => useLongPress({ onLongPress }))
    act(() => result.current.bind().onPointerDown({ clientX: 0, clientY: 0 } as unknown as React.PointerEvent))
    act(() => vi.advanceTimersByTime(500))
    expect(onLongPress).toHaveBeenCalledOnce()
  })

  it('cancela se pointerup antes do duration', () => {
    const onLongPress = vi.fn()
    const { result } = renderHook(() => useLongPress({ onLongPress }))
    const bind = result.current.bind()
    act(() => bind.onPointerDown({ clientX: 0, clientY: 0 } as unknown as React.PointerEvent))
    act(() => vi.advanceTimersByTime(200))
    act(() => bind.onPointerUp())
    act(() => vi.advanceTimersByTime(500))
    expect(onLongPress).not.toHaveBeenCalled()
  })

  it('cancela se movimento > 10px', () => {
    const onLongPress = vi.fn()
    const { result } = renderHook(() => useLongPress({ onLongPress }))
    const bind = result.current.bind()
    act(() => bind.onPointerDown({ clientX: 0, clientY: 0 } as unknown as React.PointerEvent))
    act(() => bind.onPointerMove({ clientX: 15, clientY: 0 } as unknown as React.PointerEvent))
    act(() => vi.advanceTimersByTime(500))
    expect(onLongPress).not.toHaveBeenCalled()
  })

  it('duration customizável', () => {
    const onLongPress = vi.fn()
    const { result } = renderHook(() => useLongPress({ onLongPress, duration: 1000 }))
    act(() => result.current.bind().onPointerDown({ clientX: 0, clientY: 0 } as unknown as React.PointerEvent))
    act(() => vi.advanceTimersByTime(500))
    expect(onLongPress).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(500))
    expect(onLongPress).toHaveBeenCalledOnce()
  })
})
