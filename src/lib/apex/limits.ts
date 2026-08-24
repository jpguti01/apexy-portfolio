// Limites do chat Apex por tier de assinatura.
// Migrado de quota DIÁRIA -> SEMANAL (mensagens por semana, métrica que casa
// com uso real esporádico do chat). Master ganha bônus: mesma cota Pro +
// acesso a especialista humano (botão "Falar com especialista" no /suporte).
//
// IMPORTANTE: campos `dailyMessages` e `isUnlimited()` mantidos durante
// migração para não quebrar consumers. Remover quando todos consumers migrados.

export type ApexTier = 'free' | 'pro' | 'master'

export interface ApexTierLimits {
  /** Mensagens por semana (janela rolante seg–dom). Métrica oficial. */
  weeklyMessages: number
  /** Master tem botão "Falar com especialista" sempre visível. */
  hasHumanSpecialist: boolean
  /** Modelo Claude usado pra esse tier no chat IA. */
  model: 'haiku' | 'sonnet'
  /** Max tokens da resposta do modelo. */
  maxTokens: number
  /** Diretriz inserida no system prompt para forçar brevidade. */
  styleHint: string
  /** @deprecated Mantido apenas para backward-compat. Use weeklyMessages. */
  dailyMessages: number
}

export const APEX_LIMITS: Record<ApexTier, ApexTierLimits> = {
  free: {
    weeklyMessages: 10,
    hasHumanSpecialist: false,
    model: 'haiku',
    maxTokens: 220,
    dailyMessages: 10,
    styleHint:
      'Plano FREE: respostas SEMPRE em no maximo 2-3 frases curtas, nunca com listas longas. ' +
      'Se a pergunta exigir mais profundidade, ofereca uma resposta resumida e sugira que o ' +
      'usuario assine o Pro para receber explicacoes mais completas. Foco em uma unica ideia central.',
  },
  pro: {
    weeklyMessages: 30,
    hasHumanSpecialist: false,
    model: 'haiku',
    maxTokens: 450,
    dailyMessages: 30,
    styleHint:
      'Plano PRO: respostas concisas (1 paragrafo curto OU lista de ate 4 itens). ' +
      'Pode dar mais contexto que o Free, mas evite explicacoes longas. ' +
      'Para planos personalizados completos, oriente a procurar um profissional da plataforma.',
  },
  master: {
    weeklyMessages: 30,
    hasHumanSpecialist: true,
    model: 'sonnet',
    maxTokens: 800,
    dailyMessages: Number.POSITIVE_INFINITY,
    styleHint:
      'Plano MASTER: pode dar respostas completas (ate ~150 palavras), com listas e estrutura clara. ' +
      'Ainda assim, prefira clareza a verbosidade. Se o usuario tiver duvida que exija avaliacao ' +
      'profunda, oriente-o discretamente a usar o botao "Falar com especialista" disponivel no app.',
  },
}

export function isUnlimited(_tier: ApexTier): boolean {
  return false
}

export function getMessageQuota(tier: ApexTier): number {
  return APEX_LIMITS[tier].weeklyMessages
}

export function hasHumanSpecialist(tier: ApexTier): boolean {
  return APEX_LIMITS[tier].hasHumanSpecialist
}

/** Início da semana ISO (segunda-feira) em America/Sao_Paulo. Retorna 'YYYY-MM-DD'. */
export function currentWeekStart(date: Date = new Date()): string {
  const tz = 'America/Sao_Paulo'
  const localStr = date.toLocaleString('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  const local = new Date(localStr + 'T12:00:00')
  const dow = (local.getDay() + 6) % 7 // 0 = segunda
  local.setDate(local.getDate() - dow)
  return local.toISOString().slice(0, 10)
}
