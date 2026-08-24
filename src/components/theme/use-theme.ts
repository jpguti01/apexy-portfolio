'use client'

import { createContext, useContext } from 'react'
import type { Theme, Accent } from '@/lib/theme/types'
import { DEFAULT_THEME, DEFAULT_ACCENT } from '@/lib/theme/types'

export interface ThemeContextValue {
  theme: Theme
  setTheme: (next: Theme) => void
  accent: Accent
  setAccent: (next: Accent) => void
  isReady: boolean
}

export const ThemeContext = createContext<ThemeContextValue>({
  theme: DEFAULT_THEME,
  setTheme: () => {},
  accent: DEFAULT_ACCENT,
  setAccent: () => {},
  isReady: false,
})

export function useTheme() {
  return useContext(ThemeContext)
}
