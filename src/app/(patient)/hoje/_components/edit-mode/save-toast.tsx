'use client'

import { useEffect, useState } from 'react'
import { useEditMode } from './edit-mode-provider'

export function SaveToast() {
  const { isSaving, isDirty, isEditMode } = useEditMode()
  const [visible, setVisible] = useState(false)
  const [wasEditMode, setWasEditMode] = useState(false)

  useEffect(() => {
    if (isEditMode) {
      setWasEditMode(true)
    }
    // Show toast after save completes (isEditMode went false while was saving before)
    if (!isEditMode && wasEditMode && !isSaving && !isDirty) {
      setVisible(true)
      const t = setTimeout(() => {
        setVisible(false)
        setWasEditMode(false)
      }, 2500)
      return () => clearTimeout(t)
    }
  }, [isEditMode, isSaving, isDirty, wasEditMode])

  if (!visible) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full bg-[#1a1a1f] border border-white/15 px-5 py-2.5 text-sm font-medium text-white shadow-xl backdrop-blur-sm animate-in fade-in slide-in-from-bottom-2 duration-300"
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-brand-primary">
        <polyline points="20 6 9 17 4 12" />
      </svg>
      Layout salvo
    </div>
  )
}
