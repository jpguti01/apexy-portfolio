export const THEMES = ['white', 'light-gray', 'dark-gray', 'black', 'super-black'] as const

export type Theme = (typeof THEMES)[number]

export const DEFAULT_THEME: Theme = 'dark-gray'

export function isTheme(value: unknown): value is Theme {
  return typeof value === 'string' && (THEMES as readonly string[]).includes(value)
}

/* ── Design 2.0 accent ───────────────────────────────────────────────── */

export const ACCENTS = ['lime', 'orange', 'purple', 'red'] as const

export type Accent = (typeof ACCENTS)[number]

export const DEFAULT_ACCENT: Accent = 'lime'

export function isAccent(value: unknown): value is Accent {
  return typeof value === 'string' && (ACCENTS as readonly string[]).includes(value)
}
