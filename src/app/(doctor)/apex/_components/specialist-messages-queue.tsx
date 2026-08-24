'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Mail, Check, X, Loader2 } from 'lucide-react'
import type { SpecialistMessageRow } from '@/lib/specialist-messages'

const TRIGGER_LABELS: Record<string, string> = {
  streak_milestone: 'Marco de streak',
  hydration_drop: 'Hidratação caindo',
  checkin_gap: 'Gap de check-in',
  plan_revision_followup: 'Pós-revisão de plano',
  post_first_consultation: 'Pós-1ª consulta',
  manual: 'Manual',
}

interface DraftWithPatient extends SpecialistMessageRow {
  patient_id: string
  patient_name: string | null
}

interface Props {
  drafts: DraftWithPatient[]
}

export function SpecialistMessagesQueue({ drafts: initial }: Props) {
  const router = useRouter()
  const [drafts, setDrafts] = useState(initial)
  const [editing, setEditing] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')
  const [submitting, setSubmitting] = useState<string | null>(null)

  if (drafts.length === 0) {
    return (
      <div className="apex-card p-5 text-center">
        <Mail size={20} className="text-text-faint mx-auto mb-2" />
        <p className="text-sm text-text-muted">Nenhuma mensagem pendente</p>
      </div>
    )
  }

  const handleApprove = async (msg: DraftWithPatient) => {
    const final = editing === msg.id ? editValue : msg.draft_content
    setSubmitting(msg.id)
    const res = await fetch(`/api/specialist-messages/${msg.id}/approve`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ final_content: final }),
    })
    setSubmitting(null)
    if (res.ok) {
      setDrafts((d) => d.filter((x) => x.id !== msg.id))
      setEditing(null)
      router.refresh()
    } else {
      alert('Erro ao enviar')
    }
  }

  const handleDismiss = async (msgId: string) => {
    if (!confirm('Descartar esta mensagem?')) return
    setSubmitting(msgId)
    const res = await fetch(`/api/specialist-messages/${msgId}/dismiss`, {
      method: 'POST',
    })
    setSubmitting(null)
    if (res.ok) {
      setDrafts((d) => d.filter((x) => x.id !== msgId))
      router.refresh()
    }
  }

  const startEdit = (msg: DraftWithPatient) => {
    setEditing(msg.id)
    setEditValue(msg.draft_content)
  }

  return (
    <div className="apex-card p-5 space-y-3">
      <div className="flex items-center gap-2 mb-2">
        <Mail size={16} className="text-brand-primary" />
        <h3 className="font-syne text-base font-extrabold text-text-primary">
          Mensagens pendentes ({drafts.length})
        </h3>
      </div>

      <ul className="space-y-3">
        {drafts.map((msg) => (
          <li
            key={msg.id}
            className="border border-border-strong rounded-card p-3 space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-syne text-xs font-bold text-text-primary truncate">
                  Pra: {msg.patient_name ?? 'Paciente'}
                </span>
                <span className="text-[10px] uppercase tracking-wide text-text-faint">
                  {TRIGGER_LABELS[msg.trigger_type] ?? msg.trigger_type}
                </span>
              </div>
            </div>

            {editing === msg.id ? (
              <textarea
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                rows={3}
                maxLength={1500}
                className="w-full bg-app-bg3 border border-border-strong rounded-input p-2 text-sm text-text-primary outline-none focus:border-brand-primary"
              />
            ) : (
              <p className="text-sm text-text-primary leading-snug">
                {msg.draft_content}
              </p>
            )}

            <div className="flex items-center gap-2">
              {editing === msg.id ? (
                <>
                  <button
                    onClick={() => handleApprove(msg)}
                    disabled={submitting === msg.id || !editValue.trim()}
                    className="inline-flex items-center gap-1 bg-brand-primary text-on-primary text-xs font-bold px-3 py-1.5 rounded-card hover:opacity-90 transition disabled:opacity-50"
                  >
                    {submitting === msg.id ? (
                      <Loader2 size={12} className="animate-spin" />
                    ) : (
                      <Check size={12} />
                    )}
                    Enviar editado
                  </button>
                  <button
                    onClick={() => setEditing(null)}
                    className="text-xs text-text-muted hover:text-text-primary"
                  >
                    Cancelar
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => handleApprove(msg)}
                    disabled={submitting === msg.id}
                    className="inline-flex items-center gap-1 bg-brand-primary text-on-primary text-xs font-bold px-3 py-1.5 rounded-card hover:opacity-90 transition disabled:opacity-50"
                  >
                    {submitting === msg.id ? (
                      <Loader2 size={12} className="animate-spin" />
                    ) : (
                      <Check size={12} />
                    )}
                    Aprovar
                  </button>
                  <button
                    onClick={() => startEdit(msg)}
                    className="text-xs text-text-muted hover:text-text-primary"
                  >
                    Editar
                  </button>
                  <button
                    onClick={() => handleDismiss(msg.id)}
                    disabled={submitting === msg.id}
                    className="ml-auto inline-flex items-center gap-1 text-xs text-brand-red hover:text-red-400 disabled:opacity-50"
                  >
                    <X size={12} /> Descartar
                  </button>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
