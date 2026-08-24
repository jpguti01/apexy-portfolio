'use client'

import type { ReactNode } from 'react'
import { useEditMode } from '../edit-mode/edit-mode-provider'
import { DraggablePanel } from '../edit-mode/draggable-panel'
import { DroppableCell } from '../edit-mode/droppable-cell'
import { GRID_COLS, GRID_ROWS, type CockpitSlotId, type PanelLayout } from '@/lib/cockpit/edit-mode'

export type SlotName = CockpitSlotId

interface Props {
  slots: Partial<Record<SlotName, ReactNode>>
}

const SLOT_LABELS: Record<CockpitSlotId, string> = {
  specimen: 'Specimen',
  welcome: 'Boas-vindas',
  streak: 'Sequência',
  hydration_quick: 'Hidratação',
  next_appointment: 'Próxima consulta',
  apex_briefing: 'Briefing IA',
  adherence_quick: 'Adesão',
  specialist: 'Especialista',
  reminders: 'Lembretes',
  vitals: 'Vitais',
  quest: 'Quest',
}

/**
 * Static (view-mode) grid classes — preserves the existing visual identity
 * with hand-tuned col-start/row-start positioning so the cockpit doesn't
 * suddenly look like a generic dashboard.
 *
 * In edit mode we switch to an auto-flow grid where each panel honours its
 * `col_span` / `row_span`, allowing free reorder via dnd-kit.
 */
const STATIC_CLASSES: Record<CockpitSlotId, string> = {
  specimen:         'col-span-4 row-span-3 flex items-center justify-center',
  welcome:          'col-start-5 col-span-8 row-start-1',
  streak:           'col-start-5 col-span-3 row-start-2',
  hydration_quick:  'col-start-8 col-span-3 row-start-2',
  next_appointment: 'col-start-11 col-span-2 row-start-2',
  apex_briefing:    'col-start-5 col-span-5 row-start-3',
  adherence_quick:  'col-start-10 col-span-3 row-start-3',
  specialist:       'col-start-3 col-span-8 row-start-4 mx-auto w-full',
  quest:            'col-start-3 col-span-8 row-start-5 mx-auto w-full',
  reminders:        'col-start-3 col-span-8 row-start-5 mx-auto w-full',
  vitals:           'col-span-12 row-start-6',
}

export function CockpitGrid({ slots }: Props) {
  const { isEditMode, layout } = useEditMode()

  const hiddenIds = new Set(layout.filter((p) => p.hidden).map((p) => p.id))

  // ---------- VIEW MODE — same layout as before ----------
  if (!isEditMode) {
    const showQuest = slots.quest !== undefined && slots.quest !== null && !hiddenIds.has('quest')
    const remindersSlot = slots.reminders
    const showReminders =
      remindersSlot !== undefined && remindersSlot !== null && !showQuest && !hiddenIds.has('reminders')

    function wrapStatic(id: CockpitSlotId, content: ReactNode) {
      if (!content || hiddenIds.has(id)) return null
      return <div className={STATIC_CLASSES[id]}>{content}</div>
    }

    return (
      <div
        className="mx-auto grid max-w-[1600px] grid-cols-12 gap-3 px-6 pb-6 pt-14"
        style={{ gridTemplateRows: 'auto auto auto auto auto auto' }}
      >
        {wrapStatic('specimen', slots.specimen ?? null)}
        {wrapStatic('welcome', slots.welcome ?? null)}
        {wrapStatic('streak', slots.streak ?? null)}
        {wrapStatic('hydration_quick', slots.hydration_quick ?? null)}
        {wrapStatic('next_appointment', slots.next_appointment ?? null)}
        {wrapStatic('apex_briefing', slots.apex_briefing ?? null)}
        {wrapStatic('adherence_quick', slots.adherence_quick ?? null)}
        {wrapStatic('specialist', slots.specialist ?? null)}
        {showQuest && wrapStatic('quest', slots.quest ?? null)}
        {showReminders && wrapStatic('reminders', remindersSlot ?? null)}
        {wrapStatic('vitals', slots.vitals ?? null)}
      </div>
    )
  }

  // ---------- EDIT MODE — fixed grid + droppable empty cells ----------
  // 1. Cards com col_start/row_start usam free positioning (explicit grid)
  // 2. Cards sem usam auto-flow ordenado por slot_index
  // 3. Células empty viram dropzones (snap on drag)
  const sorted: PanelLayout[] = [...layout]
    .filter((p) => slots[p.id] !== undefined && slots[p.id] !== null)
    .filter((p) => !p.hidden)
    .sort((a, b) => a.slot_index - b.slot_index)

  // Compute auto-flow positions pra cards sem col_start/row_start
  // Simples fluxo left-to-right top-to-bottom respeitando spans.
  const occupied = new Set<string>()
  const computedPositions: Map<CockpitSlotId, { col: number; row: number; colSpan: number; rowSpan: number }> = new Map()

  function markOccupied(col: number, row: number, colSpan: number, rowSpan: number) {
    for (let r = row; r < row + rowSpan; r++) {
      for (let c = col; c < col + colSpan; c++) {
        occupied.add(`${r}-${c}`)
      }
    }
  }
  function canPlace(col: number, row: number, colSpan: number, rowSpan: number): boolean {
    if (col + colSpan - 1 > GRID_COLS) return false
    if (row + rowSpan - 1 > GRID_ROWS) return false
    for (let r = row; r < row + rowSpan; r++) {
      for (let c = col; c < col + colSpan; c++) {
        if (occupied.has(`${r}-${c}`)) return false
      }
    }
    return true
  }
  function findNextFreeSpot(colSpan: number, rowSpan: number): { col: number; row: number } | null {
    for (let r = 1; r <= GRID_ROWS; r++) {
      for (let c = 1; c <= GRID_COLS; c++) {
        if (canPlace(c, r, colSpan, rowSpan)) return { col: c, row: r }
      }
    }
    return null
  }

  // First: place all panels com col_start/row_start explícitos (free pos)
  for (const panel of sorted) {
    if (panel.col_start != null && panel.row_start != null) {
      const colSpan = panel.col_span ?? (panel.id === 'specimen' ? 4 : 6)
      const rowSpan = panel.row_span ?? (panel.id === 'specimen' ? 3 : 1)
      computedPositions.set(panel.id, {
        col: panel.col_start,
        row: panel.row_start,
        colSpan,
        rowSpan,
      })
      markOccupied(panel.col_start, panel.row_start, colSpan, rowSpan)
    }
  }

  // Then: auto-flow os restantes nos cells livres
  for (const panel of sorted) {
    if (computedPositions.has(panel.id)) continue
    const colSpan = panel.col_span ?? (panel.id === 'specimen' ? 4 : 6)
    const rowSpan = panel.row_span ?? (panel.id === 'specimen' ? 3 : 1)
    const spot = findNextFreeSpot(colSpan, rowSpan)
    if (spot) {
      computedPositions.set(panel.id, { col: spot.col, row: spot.row, colSpan, rowSpan })
      markOccupied(spot.col, spot.row, colSpan, rowSpan)
    }
  }

  // Compute empty cells pra renderizar como dropzones
  const emptyCells: Array<{ row: number; col: number }> = []
  for (let r = 1; r <= GRID_ROWS; r++) {
    for (let c = 1; c <= GRID_COLS; c++) {
      if (!occupied.has(`${r}-${c}`)) {
        emptyCells.push({ row: r, col: c })
      }
    }
  }

  return (
    <div className="relative">
      {/* Grid background overlay — dotted pattern sutil */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none z-0 opacity-[0.18]"
        style={{
          backgroundImage:
            'radial-gradient(circle, rgba(212, 245, 106, 0.6) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      <div
        className="relative z-10 grid gap-4 px-6 py-6 max-w-[1600px] mx-auto"
        style={{
          gridTemplateColumns: `repeat(${GRID_COLS}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${GRID_ROWS}, 120px)`,
        }}
      >
        {/* Empty cells — droppables com highlight on hover */}
        {emptyCells.map(({ row, col }) => (
          <DroppableCell key={`empty-${row}-${col}`} row={row} col={col} />
        ))}

        {/* Cards posicionados explicitamente */}
        {sorted.map((panel) => {
          const content = slots[panel.id]
          if (!content) return null
          const pos = computedPositions.get(panel.id)
          if (!pos) return null

          const fixedSize = panel.id === 'specimen'

          return (
            <div
              key={panel.id}
              style={{
                gridColumn: `${pos.col} / span ${Math.min(GRID_COLS - pos.col + 1, pos.colSpan)}`,
                gridRow: `${pos.row} / span ${Math.max(1, pos.rowSpan)}`,
              }}
              className="flex min-w-0"
            >
              <DraggablePanel
                panelId={panel.id}
                label={SLOT_LABELS[panel.id]}
                currentSize={pos.colSpan}
                currentRowSpan={pos.rowSpan}
                fixedSize={fixedSize}
              >
                <div className="w-full h-full">{content}</div>
              </DraggablePanel>
            </div>
          )
        })}
      </div>
    </div>
  )
}
