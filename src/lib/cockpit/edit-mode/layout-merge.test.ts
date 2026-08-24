import { describe, it, expect } from 'vitest'
import { mergeLayout, applyVisibility, applyReorder } from './layout-merge'
import type { DashboardLayout, CockpitSlotId } from './types'

describe('mergeLayout', () => {
  it('retorna default order quando saved é null', () => {
    const result = mergeLayout(null)
    expect(result.length).toBe(11)
    expect(result[0].id).toBe('specimen')
  })

  it('respeita slot_index do saved layout', () => {
    const saved: DashboardLayout = {
      panels: [
        { id: 'streak', hidden: false, slot_index: 1 },
        { id: 'welcome', hidden: false, slot_index: 5 },
      ],
    }
    const result = mergeLayout(saved)
    const streakIdx = result.findIndex((p) => p.id === 'streak')
    const welcomeIdx = result.findIndex((p) => p.id === 'welcome')
    expect(streakIdx).toBeLessThan(welcomeIdx)
  })

  it('marca hidden=true quando saved diz hidden', () => {
    const saved: DashboardLayout = {
      panels: [{ id: 'next_appointment', hidden: true, slot_index: 0 }],
    }
    const result = mergeLayout(saved)
    const nextAppt = result.find((p) => p.id === 'next_appointment')
    expect(nextAppt?.hidden).toBe(true)
  })

  it('panels não no saved layout aparecem com hidden=false', () => {
    const saved: DashboardLayout = {
      panels: [{ id: 'streak', hidden: true, slot_index: 0 }],
    }
    const result = mergeLayout(saved)
    const apex = result.find((p) => p.id === 'apex_briefing')
    expect(apex?.hidden).toBe(false)
  })

  it('hidrata col_span/row_span faltantes a partir de PANEL_SIZE_DEFAULTS (v1 layouts)', () => {
    const saved: DashboardLayout = {
      panels: [{ id: 'specimen', hidden: false, slot_index: 0 }],
    }
    const result = mergeLayout(saved)
    const specimen = result.find((p) => p.id === 'specimen')
    expect(specimen?.col_span).toBe(4)
    expect(specimen?.row_span).toBe(3)
  })

  it('preserva col_span/row_span já presentes (v2 layouts)', () => {
    const saved: DashboardLayout = {
      panels: [{ id: 'welcome', hidden: false, slot_index: 0, col_span: 6, row_span: 2 }],
      version: 2,
    }
    const result = mergeLayout(saved)
    const welcome = result.find((p) => p.id === 'welcome')
    expect(welcome?.col_span).toBe(6)
    expect(welcome?.row_span).toBe(2)
  })
})

describe('applyVisibility', () => {
  const baseLayout: DashboardLayout = {
    panels: [
      { id: 'streak' as CockpitSlotId, hidden: false, slot_index: 0 },
      { id: 'welcome' as CockpitSlotId, hidden: false, slot_index: 1 },
    ],
  }

  it('marca panel como hidden', () => {
    const result = applyVisibility(baseLayout, 'streak', true)
    expect(result.panels.find((p) => p.id === 'streak')?.hidden).toBe(true)
  })

  it('adiciona entrada se panel ainda não está no layout', () => {
    const result = applyVisibility(baseLayout, 'apex_briefing', true)
    expect(result.panels.find((p) => p.id === 'apex_briefing')?.hidden).toBe(true)
  })

  it('não permite hide de specimen (pinned)', () => {
    const result = applyVisibility(baseLayout, 'specimen', true)
    const sp = result.panels.find((p) => p.id === 'specimen')
    expect(sp?.hidden ?? false).toBe(false)
  })
})

describe('applyReorder', () => {
  it('mantém specimen pinned no início', () => {
    const result = applyReorder(['welcome', 'specimen', 'streak'])
    expect(result.panels[0].id).toBe('specimen')
    expect(result.panels[0].slot_index).toBe(0)
  })

  it('atribui slot_index 0..N na nova ordem', () => {
    const result = applyReorder(['streak', 'welcome', 'apex_briefing'])
    const sortedBySlot = [...result.panels].sort((a, b) => a.slot_index - b.slot_index)
    expect(sortedBySlot[0].id).toBe('specimen')
    expect(sortedBySlot[1].id).toBe('streak')
    expect(sortedBySlot[2].id).toBe('welcome')
    expect(sortedBySlot[3].id).toBe('apex_briefing')
  })
})
