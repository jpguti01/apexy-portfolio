'use client'

import { useState, useCallback, useEffect } from 'react'
import { Share2, Check } from 'lucide-react'

interface Props {
  workoutId: string
  title: string
  authorName: string
}

export function ShareButton({ workoutId, title, authorName }: Props) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const t = window.setTimeout(() => setCopied(false), 1800)
    return () => window.clearTimeout(t)
  }, [copied])

  const handle = useCallback(async () => {
    if (typeof window === 'undefined') return
    const url = `${window.location.origin}/voce/treino/${workoutId}`
    const text = `${authorName} concluiu: ${title}`

    if (typeof navigator !== 'undefined' && 'share' in navigator) {
      try {
        await navigator.share({ title: 'Apexy', text, url })
        return
      } catch {
        // user cancelled or share unsupported — fall through to copy
      }
    }

    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      window.prompt('Copie o link:', url)
    }
  }, [workoutId, title, authorName])

  return (
    <button
      type="button"
      onClick={handle}
      className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-[13px] font-medium text-text-muted hover:text-text-primary hover:bg-[var(--material-control)] transition-colors"
      aria-label="Compartilhar treino"
    >
      {copied ? (
        <>
          <Check size={15} className="text-brand-primary" />
          <span className="text-brand-primary">Link copiado</span>
        </>
      ) : (
        <>
          <Share2 size={15} />
          <span>Compartilhar</span>
        </>
      )}
    </button>
  )
}
