'use client'

// Live collaborative editing — Supabase Realtime channel pra paciente <-> especialista.
//
// Modelo:
// - Cada paciente tem 1 channel "dashboard_collab_<patient_id>"
// - Paciente sempre conecta (listener) quando entra edit mode
// - Especialista entra via /pacientes/[id]/cockpit (separate flow)
// - Broadcasts: { type: 'layout_change', payload: DashboardLayout, by: profileId }
// - Presence: who's currently in channel (Supabase Realtime presence)
//
// Trust model: APENAS specialist com assignment ativo OU paciente próprio
// podem entrar (RLS protegido no API). Channel name não basta — server
// emite token de joining em /api/dashboard-layout/collab/start.

import { useEffect, useRef, useState, useCallback } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import type { RealtimeChannel } from '@supabase/supabase-js'
import type { DashboardLayout } from '@/lib/cockpit/edit-mode'

export interface CollabParticipant {
  profile_id: string
  name: string
  role: 'patient' | 'doctor' | 'admin'
  avatar_url: string | null
  joined_at: string
}

export interface CollabLayoutMessage {
  type: 'layout_change'
  payload: DashboardLayout
  by: string // profile_id
  timestamp: number
}

interface UseCollabOpts {
  /** Profile ID do paciente (dono da channel). */
  patientProfileId: string
  /** Profile ID do user atual (paciente ou specialist). */
  currentProfileId: string
  /** Quando true, conecta no channel. */
  enabled: boolean
  /** Recebe layout updates de outros participantes. */
  onRemoteLayoutChange?: (msg: CollabLayoutMessage) => void
}

export interface UseCollabResult {
  /** Participants (excluindo current user). */
  others: CollabParticipant[]
  /** Status conexão. */
  status: 'idle' | 'connecting' | 'subscribed' | 'error'
  /** Broadcast layout pra outros participantes. Throttle 200ms. */
  broadcastLayout: (layout: DashboardLayout) => void
  /** Disconnect manual. */
  disconnect: () => void
}

const BROADCAST_THROTTLE_MS = 200

export function useDashboardCollab(opts: UseCollabOpts): UseCollabResult {
  const { patientProfileId, currentProfileId, enabled, onRemoteLayoutChange } = opts
  const [others, setOthers] = useState<CollabParticipant[]>([])
  const [status, setStatus] = useState<UseCollabResult['status']>('idle')
  const channelRef = useRef<RealtimeChannel | null>(null)
  const lastBroadcastRef = useRef<number>(0)
  const pendingBroadcastRef = useRef<DashboardLayout | null>(null)

  const broadcastLayout = useCallback(
    (layout: DashboardLayout) => {
      const ch = channelRef.current
      if (!ch) return
      const now = Date.now()
      const elapsed = now - lastBroadcastRef.current
      pendingBroadcastRef.current = layout

      if (elapsed >= BROADCAST_THROTTLE_MS) {
        ch.send({
          type: 'broadcast',
          event: 'layout_change',
          payload: {
            type: 'layout_change',
            payload: layout,
            by: currentProfileId,
            timestamp: now,
          } satisfies CollabLayoutMessage,
        })
        lastBroadcastRef.current = now
        pendingBroadcastRef.current = null
      } else {
        // Schedule trailing send
        setTimeout(
          () => {
            if (pendingBroadcastRef.current && channelRef.current) {
              channelRef.current.send({
                type: 'broadcast',
                event: 'layout_change',
                payload: {
                  type: 'layout_change',
                  payload: pendingBroadcastRef.current,
                  by: currentProfileId,
                  timestamp: Date.now(),
                } satisfies CollabLayoutMessage,
              })
              lastBroadcastRef.current = Date.now()
              pendingBroadcastRef.current = null
            }
          },
          BROADCAST_THROTTLE_MS - elapsed,
        )
      }
    },
    [currentProfileId],
  )

  const disconnect = useCallback(() => {
    const ch = channelRef.current
    if (ch) {
      ch.unsubscribe()
      channelRef.current = null
    }
    setStatus('idle')
    setOthers([])
  }, [])

  useEffect(() => {
    if (!enabled || !patientProfileId || !currentProfileId) {
      disconnect()
      return
    }

    setStatus('connecting')

    const supaUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
    const supaKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()
    if (!supaUrl || !supaKey) {
      setStatus('error')
      return
    }
    const sb = createBrowserClient(supaUrl, supaKey)

    const channelName = `dashboard_collab_${patientProfileId}`
    const channel = sb.channel(channelName, {
      config: { presence: { key: currentProfileId } },
    })

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<CollabParticipant>()
        const flat: CollabParticipant[] = []
        for (const id in state) {
          if (id === currentProfileId) continue
          for (const entry of state[id]) {
            flat.push(entry)
          }
        }
        setOthers(flat)
      })
      .on('broadcast', { event: 'layout_change' }, ({ payload }) => {
        const msg = payload as CollabLayoutMessage
        if (msg.by === currentProfileId) return // ignore own broadcasts
        onRemoteLayoutChange?.(msg)
      })
      .subscribe(async (subStatus) => {
        if (subStatus === 'SUBSCRIBED') {
          setStatus('subscribed')
          // Fetch own profile info pra track presence
          const { data: profileRaw } = await sb
            .from('profiles')
            .select('id, name, role, avatar_url')
            .eq('id', currentProfileId)
            .maybeSingle()
          const profile = profileRaw as
            | { id: string; name: string | null; role: string | null; avatar_url: string | null }
            | null
          if (profile) {
            await channel.track({
              profile_id: profile.id,
              name: profile.name ?? 'Anônimo',
              role: (profile.role ?? 'patient') as CollabParticipant['role'],
              avatar_url: profile.avatar_url,
              joined_at: new Date().toISOString(),
            } satisfies CollabParticipant)
          }
        } else if (subStatus === 'CHANNEL_ERROR' || subStatus === 'TIMED_OUT') {
          setStatus('error')
        }
      })

    channelRef.current = channel

    return () => {
      channel.unsubscribe()
      channelRef.current = null
    }
  }, [enabled, patientProfileId, currentProfileId, onRemoteLayoutChange, disconnect])

  return { others, status, broadcastLayout, disconnect }
}
