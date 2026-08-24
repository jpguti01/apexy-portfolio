'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  DndContext,
  PointerSensor,
  TouchSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  closestCenter,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable'
import {
  mergeLayout,
  applyVisibility,
  applyReorder,
  bumpVersion,
  applyPresetToLayout,
  type CockpitSlotId,
  type DashboardLayout,
  type PanelLayout,
  type PresetId,
} from '@/lib/cockpit/edit-mode'
import { useHaptics } from '@/hooks/use-haptics'

interface EditModeContextValue {
  isEditMode: boolean
  enterEditMode: () => void
  exitEditMode: () => void
  layout: PanelLayout[]
  isDirty: boolean
  isSaving: boolean
  activeDragId: CockpitSlotId | null
  hidePanel: (id: CockpitSlotId) => void
  showPanel: (id: CockpitSlotId) => void
  reorderPanels: (newOrder: CockpitSlotId[]) => void
  cyclePanelSize: (id: CockpitSlotId) => void
  applyManualResize: (id: CockpitSlotId, colSpan: number, rowSpan: number) => void
  /** Multi-select (Fase 1b) — bulk actions */
  selectedIds: Set<CockpitSlotId>
  toggleSelect: (id: CockpitSlotId) => void
  clearSelection: () => void
  hideSelected: () => void
  saveLayout: () => Promise<void>
  resetLayout: () => Promise<void>
  /** Undo/Redo */
  undo: () => void
  redo: () => void
  canUndo: boolean
  canRedo: boolean
  /** Apply preset layout */
  applyPreset: (presetId: string) => void
  /** V2.1 Live Collab — sugestões remotas (specialist → paciente) */
  pendingRemoteLayout: DashboardLayout | null
  pendingRemoteFrom: string | null
  receiveRemoteSuggestion: (layout: DashboardLayout, fromProfileId: string) => void
  acceptRemoteSuggestion: () => void
  rejectRemoteSuggestion: () => void
}

const EditModeContext = createContext<EditModeContextValue | null>(null)

export function useEditMode(): EditModeContextValue {
  const ctx = useContext(EditModeContext)
  if (!ctx) throw new Error('useEditMode must be used within EditModeProvider')
  return ctx
}

interface Props {
  children: React.ReactNode
  initialLayout: DashboardLayout | null
}

// localStorage backup key — sync resilient if PATCH fails
const layoutCacheKey = () => 'apex:dashboard_layout:cache'

export function EditModeProvider({ children, initialLayout }: Props) {
  const [isEditMode, setIsEditMode] = useState(false)
  const [layout, setLayout] = useState<PanelLayout[]>(() => mergeLayout(initialLayout))
  const [savedLayout, setSavedLayout] = useState<DashboardLayout | null>(initialLayout)
  const [isDirty, setIsDirty] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [activeDragId, setActiveDragId] = useState<CockpitSlotId | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<CockpitSlotId>>(new Set())
  const [pendingRemoteLayout, setPendingRemoteLayout] = useState<DashboardLayout | null>(null)
  const [pendingRemoteFrom, setPendingRemoteFrom] = useState<string | null>(null)
  const haptics = useHaptics()

  // Track unsaved working layout as DashboardLayout
  const workingLayout = useRef<DashboardLayout>({
    panels: mergeLayout(initialLayout),
  })

  // Undo/Redo stacks — snapshots de DashboardLayout
  const undoStack = useRef<DashboardLayout[]>([])
  const redoStack = useRef<DashboardLayout[]>([])
  const [historyState, setHistoryState] = useState({ canUndo: false, canRedo: false })

  // Helper: salva snapshot ANTES de mutar (chamado pelos handlers)
  const pushHistory = useCallback(() => {
    const snapshot: DashboardLayout = {
      ...workingLayout.current,
      panels: workingLayout.current.panels.map((p) => ({ ...p })),
    }
    undoStack.current.push(snapshot)
    // Limita stack a 30 actions pra evitar memory leak
    if (undoStack.current.length > 30) undoStack.current.shift()
    // Toda mutação invalida redo
    redoStack.current = []
    setHistoryState({ canUndo: true, canRedo: false })
  }, [])

  const undo = useCallback(() => {
    if (undoStack.current.length === 0) return
    const previous = undoStack.current.pop()!
    // Push current pro redo
    const current: DashboardLayout = {
      ...workingLayout.current,
      panels: workingLayout.current.panels.map((p) => ({ ...p })),
    }
    redoStack.current.push(current)
    workingLayout.current = previous
    setLayout(mergeLayout(previous))
    setIsDirty(true)
    setHistoryState({ canUndo: undoStack.current.length > 0, canRedo: true })
    haptics.light()
  }, [haptics])

  const redo = useCallback(() => {
    if (redoStack.current.length === 0) return
    const next = redoStack.current.pop()!
    const current: DashboardLayout = {
      ...workingLayout.current,
      panels: workingLayout.current.panels.map((p) => ({ ...p })),
    }
    undoStack.current.push(current)
    workingLayout.current = next
    setLayout(mergeLayout(next))
    setIsDirty(true)
    setHistoryState({ canUndo: true, canRedo: redoStack.current.length > 0 })
    haptics.light()
  }, [haptics])

  // Sensors — desktop click-vs-drag distance, mobile long-press (iOS-style)
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 250, tolerance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )

  const enterEditMode = useCallback(() => {
    setIsEditMode(true)
    haptics.medium()
  }, [haptics])

  const exitEditMode = useCallback(() => {
    setIsEditMode(false)
    setSelectedIds(new Set())
    // Revert unsaved changes
    if (isDirty) {
      const reverted = mergeLayout(savedLayout)
      setLayout(reverted)
      workingLayout.current = { panels: reverted }
      setIsDirty(false)
    }
  }, [isDirty, savedLayout])

  const hidePanel = useCallback(
    (id: CockpitSlotId) => {
      pushHistory()
      workingLayout.current = applyVisibility(workingLayout.current, id, true)
      setLayout(mergeLayout(workingLayout.current))
      setIsDirty(true)
      haptics.success()
    },
    [haptics, pushHistory],
  )

  const showPanel = useCallback(
    (id: CockpitSlotId) => {
      pushHistory()
      workingLayout.current = applyVisibility(workingLayout.current, id, false)
      setLayout(mergeLayout(workingLayout.current))
      setIsDirty(true)
      haptics.heavy()
    },
    [haptics, pushHistory],
  )

  const reorderPanels = useCallback((newOrder: CockpitSlotId[]) => {
    pushHistory()
    const reordered = applyReorder(newOrder)
    // Preserve hidden state + sizes from working layout
    const existingMap = new Map(workingLayout.current.panels.map((p) => [p.id, p]))
    reordered.panels = reordered.panels.map((p) => {
      const existing = existingMap.get(p.id)
      return {
        ...p,
        hidden: existing?.hidden ?? false,
        col_span: existing?.col_span,
        row_span: existing?.row_span,
      }
    })
    workingLayout.current = reordered
    setLayout(mergeLayout(workingLayout.current))
    setIsDirty(true)
  }, [pushHistory])

  // Resize cycle pra cada painel — pre-defined sizes profissionais
  // (3=Compacto, 6=Padrão, 8=Largo, 12=Cheio). Cycle next size.
  const cyclePanelSize = useCallback(
    (id: CockpitSlotId) => {
      pushHistory()
      const SIZES = [3, 6, 8, 12]
      workingLayout.current = {
        ...workingLayout.current,
        panels: workingLayout.current.panels.map((p) => {
          if (p.id !== id) return p
          const current = p.col_span ?? 6
          const currentIdx = SIZES.indexOf(current)
          const nextSize = SIZES[(currentIdx + 1) % SIZES.length] ?? 6
          return { ...p, col_span: nextSize }
        }),
      }
      setLayout(mergeLayout(workingLayout.current))
      setIsDirty(true)
      haptics.light()
    },
    [haptics, pushHistory],
  )

  // Manual resize (desktop drag corner) — sets exact col_span and row_span
  // Bounded: col_span 3-12, row_span 1-3 (limites de UX).
  // Não pushHistory a cada pixel — só na primeira mudança pra evitar spam stack.
  const resizeFirstTickRef = useRef<{ id: CockpitSlotId; col: number; row: number } | null>(null)
  const applyManualResize = useCallback(
    (id: CockpitSlotId, colSpan: number, rowSpan: number) => {
      const currentPanel = workingLayout.current.panels.find((p) => p.id === id)
      const currentCol = currentPanel?.col_span
      const currentRow = currentPanel?.row_span
      // Push history só na primeira mudança deste drag session
      if (!resizeFirstTickRef.current || resizeFirstTickRef.current.id !== id) {
        pushHistory()
        resizeFirstTickRef.current = { id, col: currentCol ?? 6, row: currentRow ?? 1 }
      }
      const clamped = {
        col: Math.max(3, Math.min(12, colSpan)),
        row: Math.max(1, Math.min(3, rowSpan)),
      }
      if (currentCol === clamped.col && currentRow === clamped.row) return
      workingLayout.current = {
        ...workingLayout.current,
        panels: workingLayout.current.panels.map((p) =>
          p.id === id ? { ...p, col_span: clamped.col, row_span: clamped.row } : p,
        ),
      }
      setLayout(mergeLayout(workingLayout.current))
      setIsDirty(true)
    },
    [pushHistory],
  )

  // Reset resize session marker quando user para
  useEffect(() => {
    const reset = () => {
      resizeFirstTickRef.current = null
    }
    window.addEventListener('pointerup', reset)
    window.addEventListener('pointercancel', reset)
    return () => {
      window.removeEventListener('pointerup', reset)
      window.removeEventListener('pointercancel', reset)
    }
  }, [])

  const persistLocally = useCallback((layoutToSave: DashboardLayout) => {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.setItem(layoutCacheKey(), JSON.stringify(layoutToSave))
    } catch {
      /* quota or denied — silent */
    }
  }, [])

  const saveLayout = useCallback(async () => {
    setIsSaving(true)
    const layoutToSave = bumpVersion(workingLayout.current)
    persistLocally(layoutToSave)
    try {
      const res = await fetch('/api/dashboard-layout', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ layout: layoutToSave }),
      })
      if (res.ok) {
        setSavedLayout(layoutToSave)
        setIsDirty(false)
        setIsEditMode(false)
        setSelectedIds(new Set())
        haptics.success()
      } else {
        haptics.error()
      }
    } catch {
      // local fallback already applied; user keeps current visual
      haptics.error()
    } finally {
      setIsSaving(false)
    }
  }, [haptics, persistLocally])

  const resetLayout = useCallback(async () => {
    setIsSaving(true)
    try {
      const res = await fetch('/api/dashboard-layout/reset', { method: 'POST' })
      if (res.ok) {
        const defaultPanels = mergeLayout(null)
        workingLayout.current = { panels: defaultPanels }
        setLayout(defaultPanels)
        setSavedLayout(null)
        setIsDirty(false)
        setIsEditMode(false)
        setSelectedIds(new Set())
        persistLocally({ panels: defaultPanels, version: 2 })
        haptics.success()
      }
    } finally {
      setIsSaving(false)
    }
  }, [haptics, persistLocally])

  // Multi-select pra bulk actions
  const toggleSelect = useCallback((id: CockpitSlotId) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set())
  }, [])

  const hideSelected = useCallback(() => {
    if (selectedIds.size === 0) return
    pushHistory()
    let next = workingLayout.current
    for (const id of selectedIds) {
      next = applyVisibility(next, id, true)
    }
    workingLayout.current = next
    setLayout(mergeLayout(next))
    setSelectedIds(new Set())
    setIsDirty(true)
    haptics.success()
  }, [selectedIds, haptics, pushHistory])

  // ─── V2.1 Live Collab — remote suggestions (specialist → paciente) ────
  const receiveRemoteSuggestion = useCallback(
    (incomingLayout: DashboardLayout, fromProfileId: string) => {
      const incoming = JSON.stringify(incomingLayout.panels)
      const current = JSON.stringify(workingLayout.current.panels)
      if (incoming === current) return
      setPendingRemoteLayout(incomingLayout)
      setPendingRemoteFrom(fromProfileId)
      haptics.medium()
    },
    [haptics],
  )

  const acceptRemoteSuggestion = useCallback(() => {
    if (!pendingRemoteLayout) return
    pushHistory()
    workingLayout.current = pendingRemoteLayout
    setLayout(mergeLayout(pendingRemoteLayout))
    setIsDirty(true)
    setPendingRemoteLayout(null)
    setPendingRemoteFrom(null)
    haptics.success()
  }, [pendingRemoteLayout, pushHistory, haptics])

  const rejectRemoteSuggestion = useCallback(() => {
    setPendingRemoteLayout(null)
    setPendingRemoteFrom(null)
    haptics.light()
  }, [haptics])

  // Apply preset layout — substitui working layout completo pelo preset
  const applyPreset = useCallback(
    (presetId: string) => {
      pushHistory()
      const presetLayout = applyPresetToLayout(presetId as PresetId)
      if (presetLayout.panels.length === 0) return
      workingLayout.current = presetLayout
      setLayout(mergeLayout(presetLayout))
      setIsDirty(true)
      haptics.success()
    },
    [haptics, pushHistory],
  )

  // Keyboard shortcuts: Cmd+E toggle, Esc exit, Cmd+Z undo, Cmd+Shift+Z redo
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target
      if (target instanceof HTMLElement) {
        if (target.closest('input, textarea, select, [contenteditable]')) return
      }

      if ((e.metaKey || e.ctrlKey) && e.key === 'e') {
        e.preventDefault()
        setIsEditMode((prev) => {
          const next = !prev
          if (next) haptics.medium()
          else setSelectedIds(new Set())
          return next
        })
        return
      }

      // Undo: Cmd/Ctrl+Z (sem Shift)
      if ((e.metaKey || e.ctrlKey) && e.key === 'z' && !e.shiftKey && isEditMode) {
        e.preventDefault()
        if (undoStack.current.length > 0) undo()
        return
      }
      // Redo: Cmd/Ctrl+Shift+Z OR Cmd/Ctrl+Y
      if (
        isEditMode &&
        (((e.metaKey || e.ctrlKey) && e.key === 'z' && e.shiftKey) ||
          ((e.metaKey || e.ctrlKey) && e.key === 'y'))
      ) {
        e.preventDefault()
        if (redoStack.current.length > 0) redo()
        return
      }

      if (e.key === 'Escape' && isEditMode) {
        exitEditMode()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isEditMode, exitEditMode, haptics, undo, redo])

  // === dnd-kit handlers ===
  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      const id = event.active.id as CockpitSlotId
      setActiveDragId(id)
      haptics.light()
    },
    [haptics],
  )

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event
      setActiveDragId(null)
      if (!over || active.id === over.id) return

      const draggedId = active.id as CockpitSlotId
      const targetId = String(over.id)

      // ─── CASE A: drop em DroppableCell (empty cell) — free positioning ──
      // id format: "cell-r{row}-c{col}"
      if (targetId.startsWith('cell-')) {
        const overData = over.data?.current as { row?: number; col?: number } | undefined
        const row = overData?.row
        const col = overData?.col
        if (typeof row === 'number' && typeof col === 'number') {
          pushHistory()
          workingLayout.current = {
            ...workingLayout.current,
            panels: workingLayout.current.panels.map((p) =>
              p.id === draggedId
                ? { ...p, col_start: col, row_start: row }
                : p,
            ),
          }
          setLayout(mergeLayout(workingLayout.current))
          setIsDirty(true)
          haptics.medium()
        }
        return
      }

      // ─── CASE B: drop em outro card — swap positions OR reorder ────────
      const currentOrder = [...workingLayout.current.panels]
        .sort((a, b) => a.slot_index - b.slot_index)
        .map((p) => p.id)

      const fromIdx = currentOrder.indexOf(draggedId)
      const toIdx = currentOrder.indexOf(targetId as CockpitSlotId)
      if (fromIdx === -1 || toIdx === -1) return

      // Swap col_start/row_start (free positions) entre os 2 cards.
      // Se um deles não tem free position, herda do outro pra manter coerência.
      const fromPanel = workingLayout.current.panels.find((p) => p.id === draggedId)
      const toPanel = workingLayout.current.panels.find((p) => p.id === targetId)
      const fromHasFree = fromPanel?.col_start != null && fromPanel?.row_start != null
      const toHasFree = toPanel?.col_start != null && toPanel?.row_start != null

      if (fromHasFree || toHasFree) {
        pushHistory()
        workingLayout.current = {
          ...workingLayout.current,
          panels: workingLayout.current.panels.map((p) => {
            if (p.id === draggedId)
              return { ...p, col_start: toPanel?.col_start, row_start: toPanel?.row_start }
            if (p.id === targetId)
              return { ...p, col_start: fromPanel?.col_start, row_start: fromPanel?.row_start }
            return p
          }),
        }
        setLayout(mergeLayout(workingLayout.current))
        setIsDirty(true)
        haptics.medium()
        return
      }

      // Fallback: nenhum tem free position → reorder via slot_index
      const newOrder = [...currentOrder]
      newOrder.splice(fromIdx, 1)
      newOrder.splice(toIdx, 0, draggedId)

      reorderPanels(newOrder)
      haptics.medium()
    },
    [haptics, pushHistory, reorderPanels],
  )

  const handleDragCancel = useCallback(() => {
    setActiveDragId(null)
  }, [])

  // Items array for SortableContext — every visible+hidden item that lives in the grid
  const sortableIds = useMemo(
    () => layout.filter((p) => !p.hidden).map((p) => p.id),
    [layout],
  )

  return (
    <EditModeContext.Provider
      value={{
        isEditMode,
        enterEditMode,
        exitEditMode,
        layout,
        isDirty,
        isSaving,
        activeDragId,
        hidePanel,
        showPanel,
        reorderPanels,
        cyclePanelSize,
        applyManualResize,
        saveLayout,
        resetLayout,
        undo,
        redo,
        canUndo: historyState.canUndo,
        canRedo: historyState.canRedo,
        applyPreset,
        selectedIds,
        toggleSelect,
        clearSelection,
        hideSelected,
        pendingRemoteLayout,
        pendingRemoteFrom,
        receiveRemoteSuggestion,
        acceptRemoteSuggestion,
        rejectRemoteSuggestion,
      }}
    >
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <SortableContext items={sortableIds} strategy={rectSortingStrategy}>
          {children}
        </SortableContext>
      </DndContext>
    </EditModeContext.Provider>
  )
}
