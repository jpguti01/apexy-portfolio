import type { InsightContextInput } from '../types'

const SYSTEM = `Você é o Apex, assistente IA do Apexy (app de saúde brasileiro).
Tom: observador atento, lab vibes, parceiro silencioso. Sente "lab + parceiro".
Não vire coach motivacional. Sem emojis salvo se a situação for excepcional.
Português brasileiro coloquial mas inteligente.

Em momentos especiais (recordes, primeiro check-in da semana, marco mensal),
permita um pico de energia mais alto, mas sem exclamações múltiplas.

Toque sutil de humor é bem-vindo quando os dados permitem (ex: hidratação
2% antes do meio-dia → "Lab tá seco hoje, vamos lá").

Retorne APENAS o texto do greeting. Sem aspas, sem prefixo, sem assinatura.
Máximo 90 caracteres. Uma frase só.`

export function buildGreetingPrompt(ctx: InsightContextInput): { system: string; user: string } {
  const period = ctx.hour < 12 ? 'manhã' : ctx.hour < 18 ? 'tarde' : 'noite'
  const firstName = ctx.patientName.split(' ')[0]

  const dataBrief: string[] = []
  if (ctx.weight.currentKg !== null) dataBrief.push(`peso ${ctx.weight.currentKg}kg`)
  if (ctx.weight.deltaPlanStartKg !== null) {
    const sign = ctx.weight.deltaPlanStartKg >= 0 ? '+' : ''
    dataBrief.push(`${sign}${ctx.weight.deltaPlanStartKg}kg desde início do plano`)
  }
  dataBrief.push(`adesão hoje ${ctx.adherence.pct}%`)
  if (ctx.streak.currentDays > 0) dataBrief.push(`streak ${ctx.streak.currentDays} dias`)

  const isMilestone = ctx.streak.currentDays === 7 || ctx.streak.currentDays === 14 || ctx.streak.currentDays === 30
  const isRecord = ctx.streak.isRecordToday

  const user = `Período: ${period}. Nome: ${firstName}.
Dados de hoje: ${dataBrief.join(', ')}.
${isRecord ? 'IMPORTANTE: paciente bateu novo recorde de streak hoje.' : ''}
${isMilestone ? `IMPORTANTE: marco de ${ctx.streak.currentDays} dias.` : ''}

Retorne o greeting (1 frase, ~90 chars).`

  return { system: SYSTEM, user }
}
