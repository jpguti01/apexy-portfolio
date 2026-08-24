export type CockpitSlotId =
  | 'specimen' | 'welcome' | 'streak' | 'hydration_quick' | 'next_appointment'
  | 'apex_briefing' | 'adherence_quick' | 'specialist' | 'reminders' | 'vitals' | 'quest'

export interface PanelLayout {
  id: CockpitSlotId
  hidden: boolean
  slot_index: number
  /** v2 — opcional, fallback PANEL_SIZE_DEFAULTS[id] */
  col_span?: number
  row_span?: number
  /** v3 — free positioning. Quando set, override do auto-flow.
   *  col_start: 1-12 (CSS grid 1-indexed)
   *  row_start: 1-N
   *  Quando NULL/undefined, fallback pra slot_index auto-flow. */
  col_start?: number
  row_start?: number
}

export interface DashboardLayout {
  panels: PanelLayout[]
  version?: 1 | 2 | 3
}

/** Total de linhas do grid em edit mode. Define quantas dropzones renderizamos. */
export const GRID_ROWS = 8
export const GRID_COLS = 12

/** Defaults responsivos por painel — usado por mergeLayout */
export const PANEL_SIZE_DEFAULTS: Record<CockpitSlotId, { col: number; row: number }> = {
  specimen:         { col: 4, row: 3 }, // hero ratio
  welcome:          { col: 8, row: 1 },
  apex_briefing:    { col: 6, row: 2 },
  specialist:       { col: 6, row: 2 },
  vitals:           { col: 6, row: 1 },
  quest:            { col: 6, row: 1 },
  reminders:        { col: 6, row: 1 },
  streak:           { col: 3, row: 1 },
  hydration_quick:  { col: 3, row: 1 },
  next_appointment: { col: 3, row: 1 },
  adherence_quick:  { col: 3, row: 1 },
}

export const PINNED_SLOTS: CockpitSlotId[] = ['specimen']

/** Pinned panels can be reordered but never hidden. */
export const REMOVABLE_SLOTS = (id: CockpitSlotId): boolean => !PINNED_SLOTS.includes(id)

export const DEFAULT_ORDER: CockpitSlotId[] = [
  'specimen', 'welcome', 'streak', 'hydration_quick', 'next_appointment',
  'apex_briefing', 'adherence_quick', 'specialist', 'reminders', 'vitals', 'quest',
]
