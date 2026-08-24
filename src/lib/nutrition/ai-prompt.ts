import type { Signature } from '@/lib/plans/signature'

export const NUTRITION_PROMPT_VERSION = 'nutrition_v2'

export function buildPrompt(sig: Signature, targets: {
  kcal: number; protein_g: number; carbs_g: number; fat_g: number
}): string {
  return `Voce eh um nutricionista. Crie um plano alimentar diario completo em JSON.

Perfil do paciente:
- Sexo: ${sig.sex}
- Idade: ${sig.age_band}
- IMC: ${sig.bmi_band}
- Objetivo: ${sig.goal}
- Restricao alimentar: ${sig.diet_restriction}
- Nivel de treino: ${sig.training_level}

Targets diarios:
- Calorias: ${targets.kcal} kcal
- Proteina: ${targets.protein_g} g
- Carboidrato: ${targets.carbs_g} g
- Gordura: ${targets.fat_g} g

Estruture em 4 refeicoes (Cafe da Manha, Almoco, Lanche, Jantar). Cada refeicao tem 3-5 alimentos com macros completos.

Respeite a restricao alimentar (vegana, sem_gluten, etc) em TODOS os alimentos.

Retorne SOMENTE JSON valido com este formato:
{
  "meals": [
    {
      "meal_type": "Cafe da Manha",
      "time": "07:00",
      "foods": [
        {
          "name": "Aveia em flocos",
          "quantity": 50,
          "unit": "g",
          "weight_g": 50,
          "protein_g": 6.5,
          "fat_g": 3.2,
          "carbs_g": 33,
          "calories": 190
        }
      ]
    }
  ]
}

Sem markdown. Sem texto antes/depois. So JSON.`
}

/** @deprecated use hashSignature de @/lib/plans/signature */
export function hashQuiz(_quiz: unknown): string {
  throw new Error('hashQuiz deprecated - use hashSignature from @/lib/plans/signature')
}

/** @deprecated use NUTRITION_PROMPT_VERSION */
export const PROMPT_VERSION = NUTRITION_PROMPT_VERSION
