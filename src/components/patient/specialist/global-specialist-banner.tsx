'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Mail, X } from 'lucide-react'

interface Props {
  message: { id: string; content: string } | null
}

const STORAGE_KEY_PREFIX = 'spec-msg:dismissed:'

export function GlobalSpecialistBanner({ message }: Props) {
  const router = useRouter()
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    if (!message) return
    try {
      if (sessionStorage.getItem(STORAGE_KEY_PREFIX + message.id) === '1') {
        setHidden(true)
      }
    } catch {}
  }, [message])

  if (!message || hidden) return null

  const handleDismiss = () => {
    try {
      sessionStorage.setItem(STORAGE_KEY_PREFIX + message.id, '1')
    } catch {}
    setHidden(true)
  }

  const handleSee = () => {
    router.push(`/suporte?msg=${message.id}`)
  }

  const preview =
    message.content.length > 80 ? message.content.slice(0, 77) + '…' : message.content

  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[55] max-w-[600px] mx-auto px-4 w-full">
      <div className="apex-card border border-brand-primary/30 bg-brand-primary/5 backdrop-blur-md flex items-center gap-3 p-3 shadow-2xl">
        <Mail size={16} className="text-brand-primary flex-shrink-0" />
        <p className="text-xs text-text-primary flex-1 truncate">
          <span className="font-bold">Sua especialista te mandou uma mensagem.</span>{' '}
          <span className="text-text-muted">{preview}</span>
        </p>
        <button
          onClick={handleSee}
          className="text-xs font-syne font-bold text-brand-primary hover:text-brand-primary/80 transition flex-shrink-0"
        >
          Ver
        </button>
        <button
          onClick={handleDismiss}
          aria-label="Fechar"
          className="text-text-faint hover:text-text-muted flex-shrink-0"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  )
}
