'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Sparkles, Loader2 } from 'lucide-react'
import { EditModeProvider, useEditMode } from '@/app/(patient)/hoje/_components/edit-mode/edit-mode-provider'
import { CockpitGridSpecialist } from './cockpit-grid-specialist'
import {
  useDashboardCollab,
  type CollabLayoutMessage,
} from '@/lib/cockpit/collab/use-dashboard-collab'
import type { DashboardLayout } from '@/lib/cockpit/edit-mode'
import { CollabPresenceIndicator } from '@/app/(patient)/hoje/_components/edit-mode/collab-presence-indicator'

interface Props {
  patientProfileId: string
  patientName: string
  currentProfileId: string
  initialLayout: DashboardLayout | null
}

/**
 * Specialist-side cockpit view — mounta o EditModeProvider com layout do paciente,
 * conecta CollabLiveSync com role=specialist (broadcast pro paciente), e renderiza
 * o CockpitGrid em edit mode pré-ativado pra arrastar/redimensionar.
 *
 * Difere do /hoje patient page:
 * - Edit mode SEMPRE ativo (specialist tá em modo coaching)
 * - Save persiste no PATCH /api/dashboard-layout (mas seria ideal patient confirmar)
 * - V1: specialist edit livre + broadcast; V2: patient confirma cada mudança
 */
export function CockpitSpecialistView(props: Props) {
  return (
    <EditModeProvider initialLayout={props.initialLayout}>
      <CockpitSpecialistInner {...props} />
    </EditModeProvider>
  )
}

function CockpitSpecialistInner({
  patientProfileId,
  patientName,
  currentProfileId,
}: Props) {
  const { enterEditMode, isEditMode, layout } = useEditMode()
  const [showWelcome, setShowWelcome] = useState(true)

  // Auto-enter edit mode na primeira renderização — specialist tá aqui pra editar
  useEffect(() => {
    if (!isEditMode) enterEditMode()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Hook collab — broadcast specialist's layout changes pro paciente
  function handleRemote(msg: CollabLayoutMessage) {
    // V1 MVP: log apenas. V2 vai aplicar setRemoteLayout no provider
    if (typeof window !== 'undefined' && process.env.NODE_ENV !== 'production') {

      console.info('[cockpit] remote from patient', msg.timestamp)
    }
  }

  const { others, status, broadcastLayout } = useDashboardCollab({
    patientProfileId,
    currentProfileId,
    enabled: true,
    onRemoteLayoutChange: handleRemote,
  })

  // Broadcast layout enquanto edit mode ativo + connected
  useEffect(() => {
    if (status !== 'subscribed') return
    broadcastLayout({ panels: layout, version: 3 })
  }, [layout, status, broadcastLayout])

  // Dismiss welcome após 4s
  useEffect(() => {
    const t = setTimeout(() => setShowWelcome(false), 4000)
    return () => clearTimeout(t)
  }, [])

  return (
    <>
      <CollabPresenceIndicator others={others} status={status} />

      {showWelcome && (
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -20, opacity: 0 }}
          className="
            fixed top-20 left-1/2 -translate-x-1/2 z-[55]
            flex items-center gap-2
            rounded-full
            bg-brand-primary/15 border border-brand-primary/30
            backdrop-blur-xl
            px-3 py-2
            shadow-lg shadow-brand-primary/20
          "
        >
          <Sparkles className="size-3.5 text-brand-primary" />
          <span className="text-xs text-white">
            Editando cockpit de <strong>{patientName}</strong> — mudanças aparecem em real-time pra ele
          </span>
        </motion.div>
      )}

      {status === 'connecting' && (
        <div className="fixed bottom-6 left-6 z-50 flex items-center gap-2 px-3 py-2 rounded-full bg-black/80 border border-white/15 text-xs text-white/70">
          <Loader2 className="size-3 animate-spin" />
          Conectando channel…
        </div>
      )}

      {status === 'error' && (
        <div className="fixed bottom-6 left-6 z-50 px-3 py-2 rounded-full bg-red-950/80 border border-red-500/40 text-xs text-red-200">
          ⚠ Erro de conexão Realtime
        </div>
      )}

      <CockpitGridSpecialist />
    </>
  )
}
