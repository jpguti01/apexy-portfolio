'use client'

import { useEffect, useRef, type Ref } from 'react'
import { useSearchParams } from 'next/navigation'
import type { SpecialistMessageRow } from '@/lib/specialist-messages'

interface Props {
  messages: SpecialistMessageRow[]
}

export function SpecialistMessagesHistory({ messages }: Props) {
  const searchParams = useSearchParams()
  const focusedId = searchParams.get('msg')
  const containerRef = useRef<HTMLElement | null>(null)
  const markedSeen = useRef<Set<string>>(new Set())

  useEffect(() => {
    if (!focusedId) return
    const target = document.getElementById(`spec-msg-${focusedId}`)
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }

    const targetMsg = messages.find((m) => m.id === focusedId)
    if (targetMsg && targetMsg.status === 'sent' && !markedSeen.current.has(focusedId)) {
      markedSeen.current.add(focusedId)
      fetch(`/api/specialist-messages/${focusedId}/seen`, { method: 'POST' }).catch(() => {})
    }
  }, [focusedId, messages])

  if (messages.length === 0) return null

  return (
    <section
      ref={containerRef as Ref<HTMLElement>}
      className="flex-shrink-0 px-5 py-3 border-b border-white/5 space-y-2 max-h-[40vh] overflow-y-auto"
    >
      <h2 className="text-[10px] uppercase tracking-wide font-bold text-text-muted">
        Mensagens da sua especialista
      </h2>
      {messages.map((m) => (
        <article
          key={m.id}
          id={`spec-msg-${m.id}`}
          className="apex-card p-3 transition-shadow"
          style={
            focusedId === m.id ? { boxShadow: '0 0 0 2px var(--color-primary)' } : undefined
          }
        >
          <p className="text-sm text-text-primary leading-snug whitespace-pre-wrap">
            {m.final_content ?? m.draft_content}
          </p>
          <p className="text-[10px] text-text-faint mt-1">
            {new Date(m.sent_at ?? m.created_at).toLocaleDateString('pt-BR', {
              day: '2-digit',
              month: 'long',
            })}
          </p>
        </article>
      ))}
    </section>
  )
}
