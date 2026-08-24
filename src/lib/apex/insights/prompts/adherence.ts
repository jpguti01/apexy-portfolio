import type { InsightContextInput } from '../types'

const SYSTEM = `Você é o Apex. Gera insights curtos sobre adesão diária do paciente.
Tom: observador do estado atual, prático, parceiro.
Foco no que tá faltando OU no que tá sólido — sem ambos.
Português brasileiro coloquial. Máximo 120 caracteres. Uma frase.

Sem aspas, sem prefixo. Apenas o texto puro.

Quando 100%: validação calma, não exagerada.
Quando 75-99%: aponta o que falta, levemente.
Quando 50-74%: tom neutro, observa.
Quando <50%: tom acolhedor, sem cobrar. Sugere uma coisa só.`

export function buildAdherencePrompt(ctx: InsightContextInput): { system: string; user: string } {
  const pending = ctx.adherence.sectorsPending.length > 0
    ? ctx.adherence.sectorsPending.join(' e ')
    : 'nada — fechou tudo'

  const user = `Estado de hoje:
- Adesão: ${ctx.adherence.pct}%
- Metas fechadas: ${ctx.adherence.sectorsDone}/4
- Pendente: ${pending}
- Hora atual: ${ctx.hour}h

Gere insight (~120 chars, 1 frase).`

  return { system: SYSTEM, user }
}
