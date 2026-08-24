import type { Transition, Variants } from 'framer-motion'

/**
 * Apple-inspired motion language.
 * - Spring physics para interações gestuais e stateful
 * - Curvas cinemáticas (ease-out pronunciado) para entradas
 * - Durações curtas (180–420ms) — movimentos sempre leves
 * - Respeita prefers-reduced-motion via `reduced` helpers
 */

// ── Curvas ────────────────────────────────────────────────────────────────
// "Apple standard" — saída rápida, chegada suave
export const easeApple = [0.32, 0.72, 0, 1] as const
// Material-like standard (usado nas micro-interações de UI)
export const easeStandard = [0.4, 0, 0.2, 1] as const
// Entrance/reveal — ease-out forte, sensação de chegada
export const easeEmphasized = [0.16, 1, 0.3, 1] as const

// ── Durações ──────────────────────────────────────────────────────────────
export const dur = {
  fast: 0.18,
  base: 0.28,
  slow: 0.42,
  page: 0.26,
} as const

// ── Springs ───────────────────────────────────────────────────────────────
// Tap/press — reativo, quase sem overshoot
export const springTap: Transition = { type: 'spring', stiffness: 500, damping: 38, mass: 0.6 }
// Micro UI (toggles, tabs, sheets pequenos) — rápido + firme
export const springUI: Transition = { type: 'spring', stiffness: 420, damping: 36, mass: 0.8 }
// Layout (active pills, reordering, drawers) — leve overshoot controlado
export const springLayout: Transition = { type: 'spring', stiffness: 320, damping: 32, mass: 0.9 }
// Sheet/modal — arco orgânico, chegada gentil
export const springSheet: Transition = { type: 'spring', stiffness: 260, damping: 30, mass: 1 }

// ── Variants prontos ──────────────────────────────────────────────────────
export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: dur.base, ease: easeStandard } },
  exit: { opacity: 0, transition: { duration: dur.fast, ease: easeStandard } },
}

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: dur.base, ease: easeEmphasized },
  },
  exit: {
    opacity: 0,
    y: -4,
    transition: { duration: dur.fast, ease: easeStandard },
  },
}

// Page transition — leve fade + subida sutil (Apple app open feel)
export const pageTransition: Variants = {
  hidden: { opacity: 0, y: 4, scale: 0.998 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: dur.page, ease: easeApple },
  },
  exit: {
    opacity: 0,
    y: -2,
    scale: 1,
    transition: { duration: 0.14, ease: easeStandard },
  },
}

export const reducedPageTransition: Variants = {
  hidden: { opacity: 1, y: 0, scale: 1 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.01 } },
  exit: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.01 } },
}

// Horizontal slide — usado em tabs / segmented controls
export const slideX = (dir: 1 | -1 = 1): Variants => ({
  hidden: { opacity: 0, x: 12 * dir },
  show: { opacity: 1, x: 0, transition: { duration: dur.base, ease: easeEmphasized } },
  exit: { opacity: 0, x: -12 * dir, transition: { duration: dur.fast, ease: easeStandard } },
})

// Stagger wrapper — para listas com entrada em cascata (Apple home cards)
export const staggerParent = (gap = 0.04): Variants => ({
  hidden: {},
  show: {
    transition: { staggerChildren: gap, delayChildren: 0.04 },
  },
})

// Sheet/Modal — rise from bottom + scale
export const sheetRise: Variants = {
  hidden: { opacity: 0, y: 40, scale: 0.96 },
  show: { opacity: 1, y: 0, scale: 1, transition: springSheet },
  exit: { opacity: 0, y: 24, scale: 0.98, transition: { duration: dur.base, ease: easeStandard } },
}

// ── Tap helpers (para motion.button / motion.div) ─────────────────────────
export const tapScale = { scale: 0.97 }
export const tapScaleSoft = { scale: 0.985 }
export const hoverLift = { y: -1 }
