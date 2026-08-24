'use client'

import { useEffect } from 'react'
import { useEditMode } from './edit-mode-provider'
import type { CockpitSlotId, PresetId } from '@/lib/cockpit/edit-mode'

/**
 * Listener pra eventos voice customize_layout — wireado com Voice Mode v1.2.
 *
 * Voice FAB dispatches 'apex:voice:customize-layout' window event quando intent
 * vira customize_layout. Esse component, mounted no /hoje, captura e aplica.
 *
 * Detalhes do payload em:
 * - src/lib/voice/parse-intent.ts (customize_layout schema)
 * - src/components/voice/voice-fab.tsx (dispatch flow)
 */
interface CustomizeLayoutEventDetail {
  action: 'apply_preset' | 'hide_panel' | 'show_panel' | 'reset'
  presetId?: PresetId
  panelId?: CockpitSlotId
}

export function VoiceCustomizeListener() {
  const { applyPreset, hidePanel, showPanel, resetLayout, enterEditMode, isEditMode } = useEditMode()

  useEffect(() => {
    function handle(e: Event) {
      const detail = (e as CustomEvent<CustomizeLayoutEventDetail>).detail
      if (!detail?.action) return

      // Auto-enter edit mode se ainda não está
      if (!isEditMode) enterEditMode()

      switch (detail.action) {
        case 'apply_preset':
          if (detail.presetId) applyPreset(detail.presetId)
          break
        case 'hide_panel':
          if (detail.panelId) hidePanel(detail.panelId)
          break
        case 'show_panel':
          if (detail.panelId) showPanel(detail.panelId)
          break
        case 'reset':
          void resetLayout()
          break
      }
    }

    window.addEventListener('apex:voice:customize-layout', handle as EventListener)
    return () => window.removeEventListener('apex:voice:customize-layout', handle as EventListener)
  }, [applyPreset, hidePanel, showPanel, resetLayout, enterEditMode, isEditMode])

  return null
}
