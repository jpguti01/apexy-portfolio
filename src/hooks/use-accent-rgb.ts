'use client'

import { useEffect, useState, type RefObject } from 'react'

const DEFAULT_RGB = '212 245 106' // Apexy lime #d4f56a

/**
 * Returns the current `--color-primary-rgb` value as a space-separated
 * channel string (e.g. `"212 245 106"` for lime).
 *
 * Use this in places where Tailwind utilities can't reach — JS-built
 * CSS strings such as `conic-gradient(...)`, `radial-gradient(...)`,
 * dynamic SVG `fill`, or `style={{ background: ... }}` with computed
 * stops.
 *
 * The hook is reactive: it observes mutations on `<html>` for
 * `data-design` and `data-accent` attribute changes (set by
 * ThemeProvider), so the returned value updates without remount.
 *
 * Optionally accepts a ref to an element. When provided, reads the
 * computed --color-primary-rgb at THAT element, which respects any
 * local [data-design="2.0"] wrapper above it. When omitted, reads
 * from `<html>`.
 *
 * @example
 * const rgb = useAccentRgb()
 * <div style={{ background: `conic-gradient(rgb(${rgb}) 0% 80%, transparent 80%)` }} />
 */
export function useAccentRgb(targetRef?: RefObject<HTMLElement | null>): string {
  const [rgb, setRgb] = useState(DEFAULT_RGB)

  useEffect(() => {
    const target = targetRef?.current ?? document.documentElement

    const read = () => {
      const value = getComputedStyle(target)
        .getPropertyValue('--color-primary-rgb')
        .trim()
      setRgb(value || DEFAULT_RGB)
    }

    read()

    const observer = new MutationObserver(read)
    observer.observe(document.documentElement, {
      attributes: true,
      subtree: true,
      attributeFilter: ['data-design', 'data-accent', 'data-theme'],
    })

    return () => observer.disconnect()
  }, [targetRef])

  return rgb
}
