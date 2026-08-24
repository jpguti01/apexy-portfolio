import { PRESETS, type PresetId } from './presets'

/**
 * Time-based auto-layouts — dashboard sugere preset baseado no horário do dia.
 *
 * Não força aplicação — apenas SUGERE no pill superior se layout atual difere
 * do recomendado. Usuário pode aceitar com 1 click.
 *
 * Filosofia: manhã = check-in + treino, almoço = nutri, noite = recovery.
 * Cross com filosofia Apex "dashboard se reorganiza ao longo do dia".
 */

export interface TimeBasedSuggestion {
  presetId: PresetId
  reason: string
  /** 0-23 (hour of day) intervalo aplicável. */
  hourStart: number
  hourEnd: number
}

const SUGGESTIONS: TimeBasedSuggestion[] = [
  {
    presetId: 'treino',
    reason: 'Manhã — bora pro treino. Layout otimizado pra performance.',
    hourStart: 5,
    hourEnd: 10,
  },
  {
    presetId: 'nutri',
    reason: 'Horário de almoço — Nutri layout pra você acompanhar refeição + hidratação.',
    hourStart: 11,
    hourEnd: 14,
  },
  {
    presetId: 'minimal',
    reason: 'Tarde focada — Minimal pra você não se distrair.',
    hourStart: 15,
    hourEnd: 18,
  },
  {
    presetId: 'recovery',
    reason: 'Noite — Recovery layout. Sono + hidratação + descanso ativo.',
    hourStart: 19,
    hourEnd: 23,
  },
  {
    presetId: 'recovery',
    reason: 'Madrugada — Recovery vibe.',
    hourStart: 0,
    hourEnd: 4,
  },
]

/**
 * Retorna preset sugerido pra o horário atual.
 * Usa Date.getHours() local do browser (zone-aware sem deps).
 */
export function getTimeSuggestion(now: Date = new Date()): TimeBasedSuggestion | null {
  const hour = now.getHours()
  return SUGGESTIONS.find((s) => hour >= s.hourStart && hour <= s.hourEnd) ?? null
}

/**
 * Lê presetId atual do localStorage pra evitar re-sugerir o mesmo preset
 * que o usuário já dispensou hoje. Reset diário.
 */
const DISMISSED_KEY = 'apex:hoje:time_suggestion_dismissed'

interface DismissedEntry {
  date: string // YYYY-MM-DD
  presetId: PresetId
}

export function isSuggestionDismissed(suggestion: TimeBasedSuggestion): boolean {
  if (typeof window === 'undefined') return false
  try {
    const raw = window.localStorage.getItem(DISMISSED_KEY)
    if (!raw) return false
    const entry = JSON.parse(raw) as DismissedEntry
    const today = new Date().toISOString().slice(0, 10)
    return entry.date === today && entry.presetId === suggestion.presetId
  } catch {
    return false
  }
}

export function dismissSuggestion(suggestion: TimeBasedSuggestion): void {
  if (typeof window === 'undefined') return
  try {
    const today = new Date().toISOString().slice(0, 10)
    const entry: DismissedEntry = { date: today, presetId: suggestion.presetId }
    window.localStorage.setItem(DISMISSED_KEY, JSON.stringify(entry))
  } catch {
    // quota — silent
  }
}

/** Convenience: nome do preset sugerido pra mostrar em UI. */
export function getSuggestionLabel(suggestion: TimeBasedSuggestion): string {
  return PRESETS[suggestion.presetId]?.name ?? suggestion.presetId
}
