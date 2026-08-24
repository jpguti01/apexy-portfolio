'use client'

import { HelpCircle } from 'lucide-react'
import { buildQuickAskMessage } from './apex-context-builder'

type PanelKind = 'weight' | 'adherence' | 'streak' | 'apex_briefing'

interface Props {
  panel: PanelKind
  state?: Parameters<typeof buildQuickAskMessage>[0]['state']
  className?: string
}

/**
 * Ícone "?" sutil que dispara evento programático pro ApexFab abrir
 * com mensagem pré-injetada baseada no contexto do painel.
 */
export function ApexQuickAskButton({ panel, state, className }: Props) {
  const handleClick = () => {
    const message = buildQuickAskMessage({ panel, state })
    window.dispatchEvent(new CustomEvent('apex:open-with-message', {
      detail: { message },
    }))
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label="Perguntar ao Apex sobre este painel"
      className={`text-text-faint hover:text-brand-primary transition-colors ${className ?? ''}`}
    >
      <HelpCircle size={14} />
    </button>
  )
}
