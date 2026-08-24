'use client'

import { useEffect, useRef } from 'react'

interface Props {
  particleCount: number
  speedMultiplier?: number
}

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  baseAlpha: number
  twinklePhase: number
  twinkleSpeed: number
}

/**
 * Estrelas ambiente — partículas com drift sutil + twinkle por sin wave.
 * Cor lê --color-text (acompanha tema: claro no dark, escuro no light).
 * Respeita prefers-reduced-motion.
 */
export function AmbientParticles({ particleCount, speedMultiplier = 1 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const particlesRef = useRef<Particle[]>([])
  const rafRef = useRef<number>(0)
  const lastFrameRef = useRef<number>(0)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Lê --color-text do parent pra ficar tema-aware. Fallback pra branco se faltar.
    const readStarColor = (): string => {
      try {
        const parent = canvas.parentElement
        if (!parent) return '255, 255, 255'
        const cs = getComputedStyle(parent)
        const raw = cs.getPropertyValue('--color-text').trim() || '#F0ECE3'
        return hexToRgbString(raw)
      } catch {
        return '255, 255, 255'
      }
    }

    let starColor = readStarColor()

    const resize = () => {
      const dpr = window.devicePixelRatio || 1
      const parent = canvas.parentElement
      if (!parent) return
      const w = parent.clientWidth
      const h = parent.clientHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.scale(dpr, dpr)
    }

    resize()
    window.addEventListener('resize', resize)

    // Re-lê cor ao trocar de tema (data-theme muda em <html>)
    const themeObserver = new MutationObserver(() => {
      starColor = readStarColor()
    })
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    })

    const reducedMotion = (() => {
      if (typeof document === 'undefined') return false
      const explicit = document.documentElement.getAttribute('data-reduce-motion')
      if (explicit === 'true') return true
      if (explicit === 'false') return false
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches
    })()

    const parent = canvas.parentElement
    if (!parent) return
    const w = parent.clientWidth
    const h = parent.clientHeight
    const count = Math.max(0, Math.min(50, particleCount))
    particlesRef.current = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.1 * speedMultiplier,
      vy: (Math.random() - 0.5) * 0.1 * speedMultiplier,
      size: 0.6 + Math.random() * 1.2,
      baseAlpha: 0.18 + Math.random() * 0.28,
      twinklePhase: Math.random() * Math.PI * 2,
      twinkleSpeed: 0.0006 + Math.random() * 0.0014,
    }))

    if (reducedMotion) {
      ctx.clearRect(0, 0, w, h)
      for (const p of particlesRef.current) {
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(${starColor}, ${p.baseAlpha})`
        ctx.fill()
      }
      return () => {
        window.removeEventListener('resize', resize)
        themeObserver.disconnect()
      }
    }

    const loop = (now: number) => {
      if (now - lastFrameRef.current < 33) {
        rafRef.current = requestAnimationFrame(loop)
        return
      }
      lastFrameRef.current = now

      const parentEl = canvas.parentElement
      if (!parentEl) return
      const w0 = parentEl.clientWidth
      const h0 = parentEl.clientHeight
      ctx.clearRect(0, 0, w0, h0)

      for (const p of particlesRef.current) {
        p.x += p.vx
        p.y += p.vy
        if (p.x < -5) p.x = w0 + 5
        if (p.x > w0 + 5) p.x = -5
        if (p.y < -5) p.y = h0 + 5
        if (p.y > h0 + 5) p.y = -5

        // Twinkle: alpha modulado por sin entre 30% e 100% do baseAlpha
        const twinkle = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(now * p.twinkleSpeed + p.twinklePhase))
        const alpha = p.baseAlpha * twinkle

        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(${starColor}, ${alpha})`
        ctx.fill()
      }

      rafRef.current = requestAnimationFrame(loop)
    }

    rafRef.current = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(rafRef.current)
      window.removeEventListener('resize', resize)
      themeObserver.disconnect()
    }
  }, [particleCount, speedMultiplier])

  return (
    <canvas
      ref={canvasRef}
      className="cockpit-ambient-particles absolute inset-0 pointer-events-none"
      aria-hidden="true"
    />
  )
}

function hexToRgbString(hex: string): string {
  const m = hex.replace('#', '').trim()
  if (m.length !== 6 && m.length !== 3) return '255, 255, 255'
  const full = m.length === 3 ? m.split('').map((c) => c + c).join('') : m
  const r = parseInt(full.slice(0, 2), 16)
  const g = parseInt(full.slice(2, 4), 16)
  const b = parseInt(full.slice(4, 6), 16)
  if ([r, g, b].some(Number.isNaN)) return '255, 255, 255'
  return `${r}, ${g}, ${b}`
}
