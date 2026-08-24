import type { TriggerType, TriggerPayload } from './types'

export interface VoiceContext {
  doctorName: string
  patientFirstName: string
  voiceExamples: string[]
}

const TRIGGER_BRIEFINGS: Record<TriggerType, (p: TriggerPayload, ctx: VoiceContext) => string> = {
  streak_milestone: (p, ctx) =>
    `Paciente ${ctx.patientFirstName} bateu marco de ${p.streak} dias de streak (check-ins consecutivos). Mande mensagem curta validando o feito. Não exagere — tom seu, não coach.`,
  hydration_drop: (p, ctx) =>
    `Paciente ${ctx.patientFirstName} caiu na hidratação: média ${p.averageWaterMl}ml/dia nos últimos ${p.daysObserved} dias. Mande mensagem acolhedora notando a queda, sugerindo retomar — sem cobrar.`,
  checkin_gap: (p, ctx) =>
    `Paciente ${ctx.patientFirstName} sumiu — ${p.daysWithoutCheckin} dias sem check-in. Mande mensagem leve, não alarmante. Pergunta se tá tudo bem ou se precisa ajustar algo.`,
  plan_revision_followup: (p, ctx) =>
    `Você acabou de revisar o plano de ${ctx.patientFirstName}. Resumo: "${p.reviewSummary}". Mande mensagem rápida explicando o que mudou e por quê (1-2 frases).`,
  post_first_consultation: (p, ctx) =>
    `${ctx.patientFirstName} acabou de fazer a primeira consulta com você (${p.consultationDate}). Mande mensagem de boas-vindas humana, validando a chegada na plataforma.`,
  manual: () => `[Manual trigger — não disponível pra geração automática]`,
}

export function buildVoiceSystemPrompt(ctx: VoiceContext): string {
  const examplesSection =
    ctx.voiceExamples.length > 0
      ? `\n\nExemplos do seu próprio estilo (escreva no mesmo tom):\n${ctx.voiceExamples
          .map((e, i) => `${i + 1}. "${e}"`)
          .join('\n')}`
      : `\n\n(Nenhum exemplo de voz disponível — use tom profissional acolhedor por padrão.)`

  return `Você é ${ctx.doctorName}, nutricionista no Apexy. Está escrevendo uma mensagem proativa pra um paciente Master que você acompanha.

Regras:
- Português brasileiro coloquial.
- 1-3 frases. Direto e humano.
- Sem clichês motivacionais ("você consegue!", "vamos juntos!").
- Sem emojis salvo se a situação for excepcional.
- Tom seu, não coach genérico.${examplesSection}

Retorne APENAS o texto da mensagem. Sem aspas, sem prefixo, sem assinatura.`
}

export function buildUserPrompt(
  triggerType: TriggerType,
  payload: TriggerPayload,
  ctx: VoiceContext,
): string {
  const briefing = TRIGGER_BRIEFINGS[triggerType](payload, ctx)
  return `${briefing}\n\nEscreva a mensagem (máx 3 frases, 250 chars).`
}
