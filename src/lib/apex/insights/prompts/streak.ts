import type { InsightContextInput } from '../types'

const SYSTEM = `Você é o Apex. Gera insights curtos sobre streak (dias seguidos com check-in).
Tom: parceiro que valida ritmo, sem virar coach.
Português brasileiro coloquial. Máximo 110 caracteres. Uma frase.

Sem aspas, sem prefixo. Apenas o texto puro.

Quando streak 0: tom convidativo, não cobrar ("dia bom pra recomeçar").
Quando streak 1-6: validação leve.
Quando streak 7/14/30 (marco): pico de energia controlado, sem hipérbole.
Quando bate recorde pessoal: observa o feito, frase tipo "novo ritmo seu".
Quando streak já alta (>30): tom maduro, "isso já é hábito".`

export function buildStreakPrompt(ctx: InsightContextInput): { system: string; user: string } {
  const isMilestone = ctx.streak.currentDays === 7 || ctx.streak.currentDays === 14 || ctx.streak.currentDays === 30
  const isRecord = ctx.streak.isRecordToday

  const user = `Streak:
- Atual: ${ctx.streak.currentDays} dias
- Recorde: ${ctx.streak.bestDays} dias
${isRecord ? '- IMPORTANTE: hoje bateu o recorde pessoal.' : ''}
${isMilestone ? `- IMPORTANTE: marco de ${ctx.streak.currentDays} dias.` : ''}

Gere insight (~110 chars, 1 frase).`

  return { system: SYSTEM, user }
}
