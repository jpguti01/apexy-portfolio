import { describe, it, expect, beforeEach } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useAccentRgb } from './use-accent-rgb'

describe('useAccentRgb', () => {
  beforeEach(() => {
    delete document.documentElement.dataset.design
    delete document.documentElement.dataset.accent
    delete document.documentElement.dataset.theme
    // jsdom doesn't compute CSS — set the var explicitly via inline style.
    document.documentElement.style.setProperty('--color-primary-rgb', '212 245 106')
  })

  it('returns the Apexy lime default when var is unset', () => {
    document.documentElement.style.removeProperty('--color-primary-rgb')
    const { result } = renderHook(() => useAccentRgb())
    expect(result.current).toBe('212 245 106')
  })

  it('reads --color-primary-rgb from computed style on mount', () => {
    document.documentElement.style.setProperty('--color-primary-rgb', '212 245 106')
    const { result } = renderHook(() => useAccentRgb())
    expect(result.current).toBe('212 245 106')
  })

  it('falls back to default when the var resolves to empty', () => {
    document.documentElement.style.setProperty('--color-primary-rgb', '')
    const { result } = renderHook(() => useAccentRgb())
    expect(result.current).toBe('212 245 106')
  })
})
