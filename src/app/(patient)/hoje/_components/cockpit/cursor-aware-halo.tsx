'use client'

import { useEffect, useState } from 'react'

/**
 * Cursor-aware halo: pinta um glow radial dentro do card sob o cursor.
 * Substitui a abordagem fixed-position global (que cobria tela inteira
 * e criava ruído visual). Agora age só quando o cursor está sobre um
 * elemento com a classe `apex-card` ou `cockpit-cursor-glow`.
 */
export function CursorAwareHalo() {
  const [enabled, setEnabled] = useState(true)

  useEffect(() => {
    const explicit = document.documentElement.getAttribute('data-reduce-motion')
    const reduced =
      explicit === 'true'
        ? true
        : explicit === 'false'
          ? false
          : window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) {
      setEnabled(false)
      return
    }

    let pending = false
    let lastTarget: HTMLElement | null = null

    const handleMove = (e: MouseEvent) => {
      if (pending) return
      pending = true
      requestAnimationFrame(() => {
        pending = false
        const t = e.target
        if (!(t instanceof HTMLElement)) return
        const card = t.closest<HTMLElement>('.apex-card, .cockpit-cursor-glow')
        if (lastTarget && lastTarget !== card) {
          lastTarget.style.setProperty('--cursor-glow-opacity', '0')
        }
        if (!card) {
          lastTarget = null
          return
        }
        const rect = card.getBoundingClientRect()
        const x = ((e.clientX - rect.left) / rect.width) * 100
        const y = ((e.clientY - rect.top) / rect.height) * 100
        card.style.setProperty('--cursor-glow-x', `${x}%`)
        card.style.setProperty('--cursor-glow-y', `${y}%`)
        card.style.setProperty('--cursor-glow-opacity', '1')
        lastTarget = card
      })
    }

    const handleLeave = () => {
      if (lastTarget) {
        lastTarget.style.setProperty('--cursor-glow-opacity', '0')
        lastTarget = null
      }
    }

    window.addEventListener('mousemove', handleMove)
    window.addEventListener('mouseleave', handleLeave)
    return () => {
      window.removeEventListener('mousemove', handleMove)
      window.removeEventListener('mouseleave', handleLeave)
    }
  }, [])

  if (!enabled) return null
  return null
}
