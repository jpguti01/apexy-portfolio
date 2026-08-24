'use client'

import { useEffect, useState } from 'react'
import { useEditMode } from './edit-mode-provider'
import { AddPanelFab } from './add-panel-fab'
import { LibrarySheet } from './library-sheet'
import { BulkActionsBar } from './bulk-actions-bar'
import { TimeSuggestionToast } from './time-suggestion-toast'
import { VoiceCustomizeListener } from './voice-customize-listener'
import { CollabLiveSync } from './collab-live-sync'
import { RemoteSuggestionToast } from './remote-suggestion-toast'

/**
 * Single client-side coordinator do Modo Personalização /hoje.
 * Mount once em /hoje/page.tsx ao lado do EditModeProvider.
 */
interface Props {
  /** Profile ID do paciente — habilita Live Collab quando set + currentProfileId. */
  patientProfileId?: string
  currentProfileId?: string
}

export function EditModeOverlay({ patientProfileId, currentProfileId }: Props = {}) {
  const { isEditMode } = useEditMode()
  const [sheetOpen, setSheetOpen] = useState(false)

  useEffect(() => {
    if (!isEditMode && sheetOpen) setSheetOpen(false)
  }, [isEditMode, sheetOpen])

  return (
    <>
      <AddPanelFab onClick={() => setSheetOpen(true)} />
      <LibrarySheet open={sheetOpen} onClose={() => setSheetOpen(false)} />
      <BulkActionsBar />
      <TimeSuggestionToast />
      <VoiceCustomizeListener />
      <RemoteSuggestionToast />
      {patientProfileId && currentProfileId && (
        <CollabLiveSync
          patientProfileId={patientProfileId}
          currentProfileId={currentProfileId}
        />
      )}
    </>
  )
}
