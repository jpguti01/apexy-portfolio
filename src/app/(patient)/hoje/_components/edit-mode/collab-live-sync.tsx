'use client'

// CollabLiveSync — orquestra Realtime channel + presence indicator pro paciente.
// Mounted dentro do EditModeOverlay. Quando edit mode ativo + paciente ID conhecido,
// conecta channel dashboard_collab_<patient_id>. Indicador top-left mostra
// outros participantes (specialist abrindo a mesma cockpit page).
//
// Broadcast layout: cada mudança no edit mode é re-emitida pro channel.
// Remote layout: quando OUTRO participante muda, recebemos via callback e
// passamos pro provider via prop. Em v1 MVP, broadcasts são one-way (paciente
// envia) — specialist UI vê snapshot mas não escreve ainda.

import { useCallback, useEffect } from 'react'
import { useEditMode } from './edit-mode-provider'
import {
  useDashboardCollab,
  type CollabLayoutMessage,
} from '@/lib/cockpit/collab/use-dashboard-collab'
import { CollabPresenceIndicator } from './collab-presence-indicator'

interface Props {
  /** Profile ID do paciente dono do cockpit. */
  patientProfileId: string
  /** Profile ID do user atual (paciente OU specialist). */
  currentProfileId: string
}

export function CollabLiveSync({ patientProfileId, currentProfileId }: Props) {
  const { isEditMode, layout, receiveRemoteSuggestion } = useEditMode()

  // V2.1: aplica via provider — abre RemoteSuggestionToast pro paciente
  const handleRemote = useCallback(
    (msg: CollabLayoutMessage) => {
      receiveRemoteSuggestion(msg.payload, msg.by)
    },
    [receiveRemoteSuggestion],
  )

  const { others, status, broadcastLayout } = useDashboardCollab({
    patientProfileId,
    currentProfileId,
    enabled: isEditMode,
    onRemoteLayoutChange: handleRemote,
  })

  // Broadcast cada mudança de layout enquanto edit mode ativo
  useEffect(() => {
    if (!isEditMode || status !== 'subscribed') return
    broadcastLayout({ panels: layout, version: 3 })
  }, [layout, isEditMode, status, broadcastLayout])

  return <CollabPresenceIndicator others={others} status={status} />
}
