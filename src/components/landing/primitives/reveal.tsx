'use client'

import { motion, useReducedMotion } from 'framer-motion'
import type { ReactNode } from 'react'

interface RevealProps {
  children: ReactNode
  /** Atraso em segundos antes da animacao. */
  delay?: number
  /** Distancia de translacao Y inicial. */
  y?: number
  className?: string
  as?: 'div' | 'section' | 'article' | 'header'
}

/**
 * Wrapper que faz fade-in + slide-up quando o elemento entra na viewport.
 * Respeita `prefers-reduced-motion` (renderiza sem animacao).
 *
 * Usa `whileInView` com `viewport={{ once: true }}` pra animar uma vez so —
 * resync e scroll-back nao reanima.
 */
export function Reveal({ children, delay = 0, y = 24, className, as = 'div' }: RevealProps) {
  const prefersReducedMotion = useReducedMotion()

  if (prefersReducedMotion) {
    const Wrapper = as
    return <Wrapper className={className}>{children}</Wrapper>
  }

  const MotionTag = motion[as]
  return (
    <MotionTag
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -10% 0px' }}
      transition={{ duration: 0.7, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </MotionTag>
  )
}
