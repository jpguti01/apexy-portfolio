'use client'

import { useCallback, useRef } from 'react'
import { Sparkles } from 'lucide-react'
import { useEditMode } from './edit-mode-provider'

/**
 * Discreet "Personalizar" button — top-right of the cockpit. iOS-like: also
 * supports long-press (250ms) as an alternative to a quick click for users
 * who instinctively press-and-hold a card to start editing the home screen.
 */
export function EditToggleButton() {
  const { isEditMode, enterEditMode } = useEditMode()
  const longPressTimer = useRef<number | null>(null)
  const longPressFired = useRef(false)

  const startLongPress = useCallback(() => {
    longPressFired.current = false
    longPressTimer.current = window.setTimeout(() => {
      longPressFired.current = true
      enterEditMode()
    }, 250)
  }, [enterEditMode])

  const cancelLongPress = useCallback(() => {
    if (longPressTimer.current != null) {
      clearTimeout(longPressTimer.current)
      longPressTimer.current = null
    }
  }, [])

  const handleClick = useCallback(() => {
    // If long-press already fired, swallow the click to avoid double-enter
    if (longPressFired.current) {
      longPressFired.current = false
      return
    }
    enterEditMode()
  }, [enterEditMode])

  if (isEditMode) return null

  return (
    <button
      onClick={handleClick}
      onPointerDown={startLongPress}
      onPointerUp={cancelLongPress}
      onPointerLeave={cancelLongPress}
      onPointerCancel={cancelLongPress}
      className="absolute top-4 right-4 z-20 flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 px-3 py-1.5 text-xs font-medium text-white/70 hover:text-white transition-all backdrop-blur-sm select-none"
      aria-label="Personalizar cockpit"
      title="Personalizar cockpit (Ctrl+E ou segure)"
    >
      <Sparkles className="size-3 text-brand-primary" aria-hidden />
      Personalizar
    </button>
  )
}
