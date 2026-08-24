import { renderHook } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useHaptic } from '../use-haptic'

describe('useHaptic', () => {
  let vibrateMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    vibrateMock = vi.fn().mockReturnValue(true)
    Object.defineProperty(navigator, 'vibrate', {
      value: vibrateMock,
      writable: true,
      configurable: true,
    })
  })

  afterEach(() => {
    delete (navigator as { vibrate?: unknown }).vibrate
  })

  it('expõe 6 métodos', () => {
    const { result } = renderHook(() => useHaptic())
    expect(typeof result.current.light).toBe('function')
    expect(typeof result.current.medium).toBe('function')
    expect(typeof result.current.heavy).toBe('function')
    expect(typeof result.current.success).toBe('function')
    expect(typeof result.current.error).toBe('function')
    expect(typeof result.current.selection).toBe('function')
  })

  it('light chama navigator.vibrate com 10', () => {
    const { result } = renderHook(() => useHaptic())
    result.current.light()
    expect(vibrateMock).toHaveBeenCalledWith(10)
  })

  it('success chama padrão 10-30-10', () => {
    const { result } = renderHook(() => useHaptic())
    result.current.success()
    expect(vibrateMock).toHaveBeenCalledWith([10, 30, 10])
  })

  it('respeita prefers-reduced-motion: reduce (no-op)', () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({
      matches: true,
      media: '(prefers-reduced-motion: reduce)',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as MediaQueryList)
    const { result } = renderHook(() => useHaptic())
    result.current.heavy()
    expect(vibrateMock).not.toHaveBeenCalled()
  })

  it('SSR-safe (no-op se navigator.vibrate undefined)', () => {
    delete (navigator as { vibrate?: unknown }).vibrate
    const { result } = renderHook(() => useHaptic())
    expect(() => result.current.light()).not.toThrow()
  })
})
