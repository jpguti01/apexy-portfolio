import type { Theme } from './types'

export interface ThemeConfig {
  key: Theme
  label: string
  swatch: string
  family: 'light' | 'dark'
  /** Hidden in Phase 1 (light mode not audited yet). Set to false in Phase 2. */
  disabledInPhase1: boolean
}

export const THEME_CONFIG: Record<Theme, ThemeConfig> = {
  'white':       { key: 'white',       label: 'Branco',       swatch: '#FFFFFF', family: 'light', disabledInPhase1: false },
  'light-gray':  { key: 'light-gray',  label: 'Cinza claro',  swatch: '#F1F1F3', family: 'light', disabledInPhase1: false },
  'dark-gray':   { key: 'dark-gray',   label: 'Cinza escuro', swatch: '#09090f', family: 'dark',  disabledInPhase1: false },
  'black':       { key: 'black',       label: 'Preto',        swatch: '#050507', family: 'dark',  disabledInPhase1: false },
  'super-black': { key: 'super-black', label: 'Super preto',  swatch: '#000000', family: 'dark',  disabledInPhase1: false },
}

export function getEnabledThemes(): ThemeConfig[] {
  return Object.values(THEME_CONFIG).filter((t) => !t.disabledInPhase1)
}

export function getAllThemes(): ThemeConfig[] {
  return Object.values(THEME_CONFIG)
}
