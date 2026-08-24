import {
  DEFAULT_ORDER,
  PINNED_SLOTS,
  PANEL_SIZE_DEFAULTS,
  type CockpitSlotId,
  type DashboardLayout,
  type PanelLayout,
} from './types'

/** Apply col/row span defaults from PANEL_SIZE_DEFAULTS when missing (v1 layouts).
 *  Preserva col_start/row_start (free positioning v3) se já estavam definidos. */
function hydrateSpans(p: PanelLayout): PanelLayout {
  const defaults = PANEL_SIZE_DEFAULTS[p.id]
  return {
    ...p,
    col_span: p.col_span ?? defaults?.col ?? 3,
    row_span: p.row_span ?? defaults?.row ?? 1,
    col_start: p.col_start,
    row_start: p.row_start,
  }
}

export function mergeLayout(saved: DashboardLayout | null): PanelLayout[] {
  if (!saved || !saved.panels || saved.panels.length === 0) {
    return DEFAULT_ORDER.map((id, i) =>
      hydrateSpans({ id, hidden: false, slot_index: i }),
    )
  }

  const savedMap = new Map<CockpitSlotId, PanelLayout>()
  for (const p of saved.panels) {
    if (DEFAULT_ORDER.includes(p.id)) {
      savedMap.set(p.id, { ...p })
    }
  }

  const pinned: PanelLayout[] = PINNED_SLOTS.map((id, i) =>
    hydrateSpans({ id, hidden: false, slot_index: i }),
  )

  const pinnedSet = new Set(PINNED_SLOTS)
  const nonPinned = DEFAULT_ORDER.filter((id) => !pinnedSet.has(id))

  const sorted = nonPinned.slice().sort((a, b) => {
    const aSaved = savedMap.get(a)
    const bSaved = savedMap.get(b)
    if (aSaved && bSaved) return aSaved.slot_index - bSaved.slot_index
    if (aSaved) return -1
    if (bSaved) return 1
    return DEFAULT_ORDER.indexOf(a) - DEFAULT_ORDER.indexOf(b)
  })

  const out: PanelLayout[] = [...pinned]
  let idx = pinned.length
  for (const id of sorted) {
    const saved = savedMap.get(id)
    out.push(
      hydrateSpans({
        id,
        hidden: saved?.hidden ?? false,
        slot_index: idx++,
        col_span: saved?.col_span,
        row_span: saved?.row_span,
        col_start: saved?.col_start,
        row_start: saved?.row_start,
      }),
    )
  }

  return out
}

export function applyVisibility(
  current: DashboardLayout,
  panelId: CockpitSlotId,
  hidden: boolean,
): DashboardLayout {
  if (PINNED_SLOTS.includes(panelId)) {
    return current
  }

  const panels = [...(current.panels ?? [])]
  const idx = panels.findIndex((p) => p.id === panelId)
  if (idx >= 0) {
    panels[idx] = { ...panels[idx], hidden }
  } else {
    const maxIdx = panels.reduce((max, p) => Math.max(max, p.slot_index), -1)
    panels.push({ id: panelId, hidden, slot_index: maxIdx + 1 })
  }

  return { panels, version: 2 }
}

export function applyReorder(newOrder: CockpitSlotId[]): DashboardLayout {
  const pinnedSet = new Set(PINNED_SLOTS)
  const filtered = newOrder.filter((id) => !pinnedSet.has(id) && DEFAULT_ORDER.includes(id))

  const panels: PanelLayout[] = []
  PINNED_SLOTS.forEach((id, i) => {
    panels.push({ id, hidden: false, slot_index: i })
  })
  filtered.forEach((id, i) => {
    panels.push({ id, hidden: false, slot_index: PINNED_SLOTS.length + i })
  })

  return { panels, version: 2 }
}

/** Bump persisted layout version when saving — UI hydrates spans on load.
 *  v3 = free positioning suportado (col_start/row_start). */
export function bumpVersion(layout: DashboardLayout): DashboardLayout {
  return { ...layout, version: 3 }
}
