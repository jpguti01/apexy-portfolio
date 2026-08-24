type PanelKind = 'weight' | 'adherence' | 'streak' | 'apex_briefing'

interface BuildContextInput {
  panel: PanelKind
  patientFirstName?: string
  /** Dados do estado atual passados pelo painel pra enriquecer a pergunta. */
  state?: {
    weightKg?: number | null
    weightDeltaKg?: number | null
    adherencePct?: number
    sectorsPending?: string[]
    streakDays?: number
    bestStreakDays?: number
    briefingExcerpt?: string
  }
}

/**
 * Gera mensagem inicial pra Apex chat baseada no painel clicado.
 * Tom: o paciente perguntando, em primeira pessoa.
 */
export function buildQuickAskMessage(input: BuildContextInput): string {
  const s = input.state ?? {}
  switch (input.panel) {
    case 'weight': {
      const delta = s.weightDeltaKg
      if (delta !== null && delta !== undefined && Math.abs(delta) > 0.05) {
        const trend = delta < 0 ? 'caiu' : 'subiu'
        return `Como tá minha tendência de peso? ${trend} ${Math.abs(delta).toFixed(1)}kg na última semana.`
      }
      return 'Como tá minha tendência de peso na última semana?'
    }
    case 'adherence': {
      const pct = s.adherencePct ?? 0
      const pending = s.sectorsPending ?? []
      if (pending.length > 0) {
        return `Tô com ${pct}% de adesão hoje, faltam ${pending.join(' e ')}. O que priorizar?`
      }
      return `Tô com ${pct}% de adesão hoje. Como tá meu ritmo?`
    }
    case 'streak': {
      const cur = s.streakDays ?? 0
      const best = s.bestStreakDays ?? 0
      if (cur === 0) return 'Tô em 0 dias de streak. Por onde recomeçar?'
      if (cur === best && cur >= 7) return `Bati meu recorde de ${cur} dias. Vale dobrar a aposta ou manter ritmo?`
      return `Tô com ${cur} dias seguidos (recorde: ${best}). Como manter?`
    }
    case 'apex_briefing': {
      const excerpt = s.briefingExcerpt ?? ''
      if (excerpt) return `Sobre isso que você falou: "${excerpt}" — me explica melhor?`
      return 'Me explica melhor o que você sugeriu hoje.'
    }
  }
}
