import type Anthropic from '@anthropic-ai/sdk'

export type ApexTool = Anthropic.Tool

export const APEX_TOOLS: ApexTool[] = [
  {
    name: 'propose_meal_swap',
    description:
      'Quando o usuario pede para trocar uma refeicao do plano alimentar. Recebe o ID da refeicao e a razao. Retorna 3 alternativas equivalentes em macros (frente renderiza um seletor pra usuario escolher).',
    input_schema: {
      type: 'object',
      properties: {
        meal_id: { type: 'string', description: 'UUID da nutrition_plan_meal a trocar' },
        reason: { type: 'string', description: 'Por que o usuario quer trocar (ex: nao gosto, alergia, falta ingrediente)' },
      },
      required: ['meal_id', 'reason'],
    },
  },
  {
    name: 'propose_exercise_swap',
    description:
      'Quando o usuario pede para trocar um exercicio do plano de treino. Recebe o ID e a razao. Retorna 3 alternativas equivalentes (mesmo grupo muscular).',
    input_schema: {
      type: 'object',
      properties: {
        exercise_id: { type: 'string', description: 'UUID do workout_plan_exercise a trocar' },
        reason: { type: 'string', description: 'Por que trocar (ex: dor, falta equipamento, dificuldade)' },
      },
      required: ['exercise_id', 'reason'],
    },
  },
  {
    name: 'regenerate_plan',
    description:
      'Quando o usuario pede pra gerar um plano completamente novo (alimentar, treino ou ambos). Verifica cooldown automaticamente. Pro: 45 dias minimo. Master: sem cooldown.',
    input_schema: {
      type: 'object',
      properties: {
        kind: { type: 'string', enum: ['nutrition', 'workout', 'both'] },
      },
      required: ['kind'],
    },
  },
  {
    name: 'block_with_upgrade_cta',
    description:
      'Quando o usuario eh tier FREE e tentou pedir uma acao que requer upgrade (swap ou regen). Renderiza CTA pro plano Pro.',
    input_schema: {
      type: 'object',
      properties: {
        feature: { type: 'string', enum: ['meal_swap', 'exercise_swap', 'regenerate'] },
      },
      required: ['feature'],
    },
  },
  {
    name: 'save_fact',
    description:
      'Salva um fato relevante sobre o paciente pra memoria de longo prazo. Use quando o paciente compartilhar algo persistente e util pra futuras conversas (alergias, restricoes, lesoes, preferencias, horarios, objetivos emocionais). NAO use pra estado momentaneo (humor, fome agora). Os fatos salvos sao injetados automaticamente em conversas futuras.',
    input_schema: {
      type: 'object',
      properties: {
        key: {
          type: 'string',
          enum: [
            'allergy',
            'dietary_restriction',
            'dislike',
            'preference',
            'injury',
            'medical_condition',
            'medication',
            'training_history',
            'work_schedule',
            'preferred_meal_time',
            'goal_emotional',
            'milestone',
            'note',
          ],
          description: 'Categoria do fato (escolha a mais especifica).',
        },
        value: {
          type: 'string',
          description: 'Conteudo do fato em portugues, conciso (ate 120 chars). Ex: "alergico a gluten", "lesao lombar jan/2026", "treina manhã às 6h".',
        },
        confidence: {
          type: 'integer',
          minimum: 0,
          maximum: 100,
          description: 'Confianca de 0-100. 90+ se o paciente afirmou diretamente; 60-80 se inferiu de contexto.',
        },
      },
      required: ['key', 'value'],
    },
  },
  {
    name: 'buscar_tutorial',
    description:
      'Busca tutorial em vídeo que responde a uma dúvida do usuário. Retorna link com timestamp se acha capítulo específico. Use quando o paciente perguntar como usar uma feature do app, como interpretar uma tela, ou pedir explicação que tenha vídeo correspondente.',
    input_schema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Pergunta ou intenção do usuário em português, ex: "como faço check-in", "onde vejo meu plano alimentar".',
        },
        current_route: {
          type: 'string',
          description: 'Rota atual do paciente (opcional), ex: "/hoje", "/nutricao". Ajuda a priorizar tutorial relevante ao contexto.',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'forget_fact',
    description:
      'Remove um fato salvo quando o paciente diz que nao se aplica mais. Use com cautela. Ex: paciente disse "ja nao tenho alergia a gluten" -> forget_fact key=allergy value="gluten".',
    input_schema: {
      type: 'object',
      properties: {
        key: { type: 'string', description: 'Categoria do fato a esquecer.' },
        value: { type: 'string', description: 'Valor especifico a esquecer (opcional — se omitido, esquece todos da key).' },
      },
      required: ['key'],
    },
  },
]

export function getToolByName(name: string): ApexTool | undefined {
  return APEX_TOOLS.find((t) => t.name === name)
}
