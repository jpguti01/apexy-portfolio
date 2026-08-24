'use client'

import { useEffect, useRef, useState } from 'react'
import { useInView, useReducedMotion } from 'framer-motion'

interface CountUpProps {
  /** Valor final a ser exibido (numero ou string que vira numero). */
  to: number
  /** Casas decimais. */
  decimals?: number
  /** Duracao em segundos. */
  duration?: number
  /** Sufixo opcional (ex: '%', 'x'). */
  suffix?: string
  className?: string
}

/**
 * Anima um contador de 0 ate `to` quando entra na viewport. Usa locale
 * pt-BR pra formatacao (separador de milhares com '.').
 *
 * Respeita `prefers-reduced-motion` — renderiza o valor final direto.
 */
export function CountUp({ to, decimals = 0, duration = 2.2, suffix, className }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: '0px 0px -10% 0px' })
  const prefersReducedMotion = useReducedMotion()
  const [value, setValue] = useState(prefersReducedMotion ? to : 0)

  useEffect(() => {
    if (!inView || prefersReducedMotion) return
    let raf: number
    const start = performance.now()
    const tick = (t: number) => {
      const elapsed = (t - start) / 1000
      const progress = Math.min(1, elapsed / duration)
      // expo.out — same easing GSAP uses
      const eased = 1 - Math.pow(2, -10 * progress)
      setValue(to * eased)
      if (progress < 1) raf = requestAnimationFrame(tick)
      else setValue(to)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [inView, to, duration, prefersReducedMotion])

  const formatted = value.toLocaleString('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })

  return (
    <span ref={ref} className={className}>
      {formatted}
      {suffix}
    </span>
  )
}
