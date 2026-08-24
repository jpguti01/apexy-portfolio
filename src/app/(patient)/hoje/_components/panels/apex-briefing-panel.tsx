'use client'

import { ApexEventBanner } from '@/components/apex-proactive/apex-event-banner'
import { ApexBriefingCard } from '@/components/apex-proactive/apex-briefing-card'
import { PrimaryPanel } from './primary-panel'
import { ApexQuickAskButton } from '@/components/patient/hoje/insights/apex-quick-ask-button'
import { useApexEvents } from '@/components/apex-proactive/hooks/use-apex-events'

/**
 * Painel do briefing IA — só renderiza wrapper quando há conteúdo (banner ou card).
 * Antes renderizava PrimaryPanel sempre, criando "área vazia" no grid quando
 * o paciente não tinha eventos Apex pendentes. Agora usa o mesmo hook que os
 * filhos pra saber se deve renderizar (zero conteúdo = retorna null e o slot
 * do grid some).
 */
export function ApexBriefingPanel() {
  const { banner, card } = useApexEvents()
  if (!banner && !card) return null

  return (
    <PrimaryPanel className="!p-3 relative">
      <div className="absolute top-2 right-2 z-10">
        <ApexQuickAskButton panel="apex_briefing" />
      </div>
      <div className="flex flex-col gap-2 empty:hidden">
        <ApexEventBanner />
        <ApexBriefingCard />
      </div>
    </PrimaryPanel>
  )
}
