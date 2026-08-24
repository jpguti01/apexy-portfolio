'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Mail } from 'lucide-react'

interface Props {
  initialEnabled: boolean
}

export function WeeklyRecapToggle({ initialEnabled }: Props) {
  const router = useRouter()
  const [enabled, setEnabled] = useState(initialEnabled)
  const [submitting, setSubmitting] = useState(false)

  const handleToggle = async () => {
    const next = !enabled
    setEnabled(next)
    setSubmitting(true)
    const res = await fetch('/api/push/preferences', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ weekly_recap_enabled: next }),
    })
    setSubmitting(false)
    if (!res.ok) {
      setEnabled(!next)
      return
    }
    router.refresh()
  }

  return (
    <div data-design="2.0" className="apex-card p-4">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-full bg-brand-primary/15 flex items-center justify-center flex-shrink-0">
          <Mail size={18} className="text-brand-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-3 mb-1">
            <h3 className="font-syne text-sm font-bold text-text-primary">
              Resumo semanal por email
            </h3>
            <button
              role="switch"
              aria-checked={enabled}
              aria-label="Resumo semanal"
              onClick={handleToggle}
              disabled={submitting}
              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors flex-shrink-0 ${
                enabled ? 'bg-brand-primary' : 'bg-app-bg3'
              } disabled:opacity-50`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                  enabled ? 'translate-x-5' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
          <p className="text-xs text-text-muted leading-snug">
            Domingo de manhã, um resumo da semana: streak, conquistas, hidratação
            e a próxima missão.
          </p>
        </div>
      </div>
    </div>
  )
}
