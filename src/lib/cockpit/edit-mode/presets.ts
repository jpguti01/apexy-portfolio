import { DEFAULT_ORDER, type CockpitSlotId, type DashboardLayout, type PanelLayout } from './types'

/**
 * Layout presets nomeados — Apex pre-built dashboards.
 * User troca via switcher no pill superior do Modo Personalização.
 *
 * Estratégia:
 * - Cada preset define visibilidade + ordem + (opcionalmente) sizes.
 * - Layout final é hidratado por mergeLayout, então omitir campos = usa default.
 * - Specimen sempre visível (pinned) — preset apenas reordena.
 */

export type PresetId = 'minimal' | 'treino' | 'recovery' | 'nutri'

export interface PresetDef {
  id: PresetId
  name: string
  icon: 'Sparkles' | 'Dumbbell' | 'Moon' | 'Apple'
  description: string
  /** Quais panels ficam VISIVEIS (resto = hidden, exceto specimen pinned). */
  visible: CockpitSlotId[]
  /** Ordem (slot_index) dos visíveis. Specimen sempre primeiro. */
  order: CockpitSlotId[]
  /** Sizes específicos por panel — sobrescreve defaults. */
  sizes?: Partial<Record<CockpitSlotId, { col: number; row: number }>>
}

export const PRESETS: Record<PresetId, PresetDef> = {
  minimal: {
    id: 'minimal',
    name: 'Minimal',
    icon: 'Sparkles',
    description: 'Só o essencial: specimen + check-in + adesão',
    visible: ['specimen', 'welcome', 'streak', 'adherence_quick'],
    order: ['specimen', 'welcome', 'streak', 'adherence_quick'],
    sizes: {
      welcome: { col: 8, row: 1 },
      streak: { col: 4, row: 1 },
      adherence_quick: { col: 8, row: 1 },
    },
  },
  treino: {
    id: 'treino',
    name: 'Treino',
    icon: 'Dumbbell',
    description: 'Foco em performance + recovery + vitais',
    visible: [
      'specimen',
      'welcome',
      'streak',
      'next_appointment',
      'apex_briefing',
      'vitals',
      'quest',
      'specialist',
    ],
    order: [
      'specimen',
      'welcome',
      'streak',
      'next_appointment',
      'apex_briefing',
      'vitals',
      'quest',
      'specialist',
    ],
    sizes: {
      vitals: { col: 8, row: 1 },
      quest: { col: 4, row: 1 },
    },
  },
  recovery: {
    id: 'recovery',
    name: 'Recovery',
    icon: 'Moon',
    description: 'Sono, hidratação, descanso ativo — dia de regeneração',
    visible: [
      'specimen',
      'welcome',
      'hydration_quick',
      'streak',
      'apex_briefing',
      'specialist',
      'reminders',
    ],
    order: [
      'specimen',
      'welcome',
      'hydration_quick',
      'streak',
      'apex_briefing',
      'specialist',
      'reminders',
    ],
    sizes: {
      hydration_quick: { col: 6, row: 1 },
      streak: { col: 6, row: 1 },
      apex_briefing: { col: 12, row: 2 },
    },
  },
  nutri: {
    id: 'nutri',
    name: 'Nutri',
    icon: 'Apple',
    description: 'Refeições, hidratação, adesão alimentar em destaque',
    visible: [
      'specimen',
      'welcome',
      'hydration_quick',
      'adherence_quick',
      'apex_briefing',
      'next_appointment',
      'specialist',
    ],
    order: [
      'specimen',
      'welcome',
      'hydration_quick',
      'adherence_quick',
      'apex_briefing',
      'next_appointment',
      'specialist',
    ],
    sizes: {
      hydration_quick: { col: 6, row: 1 },
      adherence_quick: { col: 6, row: 1 },
      apex_briefing: { col: 8, row: 2 },
    },
  },
}

export function listPresets(): PresetDef[] {
  return Object.values(PRESETS)
}

export function getPreset(id: string): PresetDef | null {
  return (PRESETS as Record<string, PresetDef>)[id] ?? null
}

/** Aplica um preset transformando-o em DashboardLayout v3. */
export function applyPresetToLayout(presetId: PresetId): DashboardLayout {
  const preset = PRESETS[presetId]
  if (!preset) {
    return { panels: [], version: 3 }
  }

  const visibleSet = new Set(preset.visible)
  const panels: PanelLayout[] = []

  // Cards visíveis na ordem do preset
  preset.order.forEach((id, idx) => {
    const size = preset.sizes?.[id]
    panels.push({
      id,
      hidden: false,
      slot_index: idx,
      col_span: size?.col,
      row_span: size?.row,
      // Reset free positioning — preset usa auto-flow
      col_start: undefined,
      row_start: undefined,
    })
  })

  // Cards não visíveis = hidden (specimen nunca cai aqui por estar em PINNED)
  DEFAULT_ORDER.forEach((id) => {
    if (!visibleSet.has(id)) {
      panels.push({
        id,
        hidden: true,
        slot_index: panels.length,
        col_start: undefined,
        row_start: undefined,
      })
    }
  })

  return { panels, version: 3 }
}
