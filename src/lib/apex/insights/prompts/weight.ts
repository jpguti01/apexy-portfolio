import type { InsightContextInput } from '../types'

const SYSTEM = `Você é o Apex. Gera insights curtos sobre tendência de peso.
Tom: observador científico, sem cobrar nem celebrar excessivamente.
Foco em ritmo + comparativo: vs semana passada, vs meta, vs início do plano.
Português brasileiro coloquial. Máximo 120 caracteres. Uma frase.

Sem aspas, sem prefixo. Apenas o texto puro do insight.

Quando há perda saudável (~0.3-0.7kg/semana): tom de validação calma.
Quando perda agressiva (>0.7kg/semana): observação de cautela.
Quando ganho não desejado: observação neutra, não alarmista.
Quando estagnação: observação técnica (água, ciclo, força).`

export function buildWeightPrompt(ctx: InsightContextInput): { system: string; user: string } {
  const data: string[] = []
  if (ctx.weight.currentKg !== null) data.push(`atual: ${ctx.weight.currentKg}kg`)
  if (ctx.weight.deltaWeekKg !== null) {
    const sign = ctx.weight.deltaWeekKg >= 0 ? '+' : ''
    data.push(`vs 7 dias atrás: ${sign}${ctx.weight.deltaWeekKg}kg`)
  }
  if (ctx.weight.deltaPlanStartKg !== null) {
    const sign = ctx.weight.deltaPlanStartKg >= 0 ? '+' : ''
    data.push(`vs início do plano: ${sign}${ctx.weight.deltaPlanStartKg}kg`)
  }
  if (ctx.weight.targetKg !== null) data.push(`meta: ${ctx.weight.targetKg}kg`)

  const user = `Dados de peso:
${data.join('\n')}

Gere insight curto (~120 chars, 1 frase).`

  return { system: SYSTEM, user }
}
