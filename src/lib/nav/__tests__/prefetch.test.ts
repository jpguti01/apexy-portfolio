import { renderHook, act } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useHoverPrefetch } from '../prefetch'

const prefetch = vi.fn()
vi.mock('next/navigation', () => ({ useRouter: () => ({ prefetch }) }))

describe('useHoverPrefetch', () => {
  beforeEach(() => { prefetch.mockReset(); vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })

  it('dispara prefetch após debounce 80ms', () => {
    const { result } = renderHook(() => useHoverPrefetch('/pacientes/abc'))
    act(() => { result.current.onPointerEnter() })
    expect(prefetch).not.toHaveBeenCalled()
    act(() => { vi.advanceTimersByTime(100) })
    expect(prefetch).toHaveBeenCalledWith('/pacientes/abc')
  })

  it('cancela se pointerLeave antes do debounce', () => {
    const { result } = renderHook(() => useHoverPrefetch('/pacientes/abc'))
    act(() => { result.current.onPointerEnter() })
    act(() => { vi.advanceTimersByTime(30) })
    act(() => { result.current.onPointerLeave() })
    act(() => { vi.advanceTimersByTime(100) })
    expect(prefetch).not.toHaveBeenCalled()
  })

  it('multiple onPointerEnter reseta debounce', () => {
    const { result } = renderHook(() => useHoverPrefetch('/x'))
    act(() => { result.current.onPointerEnter() })
    act(() => { vi.advanceTimersByTime(50) })
    act(() => { result.current.onPointerEnter() })
    act(() => { vi.advanceTimersByTime(50) })
    expect(prefetch).not.toHaveBeenCalled()
    act(() => { vi.advanceTimersByTime(50) })
    expect(prefetch).toHaveBeenCalledTimes(1)
  })

  it('debounce customizável via segundo arg', () => {
    const { result } = renderHook(() => useHoverPrefetch('/x', 200))
    act(() => { result.current.onPointerEnter() })
    act(() => { vi.advanceTimersByTime(100) })
    expect(prefetch).not.toHaveBeenCalled()
    act(() => { vi.advanceTimersByTime(150) })
    expect(prefetch).toHaveBeenCalledTimes(1)
  })

  it('cleanup ao desmontar limpa timer pendente', () => {
    const { result, unmount } = renderHook(() => useHoverPrefetch('/x'))
    act(() => { result.current.onPointerEnter() })
    unmount()
    act(() => { vi.advanceTimersByTime(200) })
    expect(prefetch).not.toHaveBeenCalled()
  })

  it('prefetch por foco dispara sem debounce perceptivel', () => {
    const { result } = renderHook(() => useHoverPrefetch('/foco'))
    act(() => { result.current.onFocus() })
    act(() => { vi.advanceTimersByTime(0) })
    expect(prefetch).toHaveBeenCalledWith('/foco')
  })

  it('prefetch por touchStart dispara sem debounce perceptivel', () => {
    const { result } = renderHook(() => useHoverPrefetch('/toque'))
    act(() => { result.current.onTouchStart() })
    act(() => { vi.advanceTimersByTime(0) })
    expect(prefetch).toHaveBeenCalledWith('/toque')
  })
})
