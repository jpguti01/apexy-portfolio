import type { Signature } from '@/lib/plans/signature'

export const WORKOUT_PROMPT_VERSION = 'workout_v1'

export function buildWorkoutPrompt(sig: Signature, params?: { equipment?: string }): string {
  const equipment = params?.equipment ?? 'academia completa'
  const daysLabel = ({
    '2-3': '2 a 3 dias por semana',
    '4-5': '4 a 5 dias por semana',
    '6-7': '6 a 7 dias por semana',
  } as const)[sig.training_days]

  return `Voce eh um treinador profissional. Crie um plano de treino COMPLETO em JSON valido.

Perfil do aluno:
- Sexo: ${sig.sex}
- Faixa etaria: ${sig.age_band}
- Faixa de IMC: ${sig.bmi_band}
- Objetivo: ${sig.goal}
- Nivel: ${sig.training_level}
- Frequencia: ${daysLabel}
- Equipamento: ${equipment}

Regras:
- Divida o treino em N dias coerentes com a frequencia (split tradicional ou full-body de acordo com nivel)
- Cada dia tem 4-7 exercicios bem escolhidos pro grupo muscular do dia
- Respeite o objetivo: emagrecer => mais reps + curto descanso, ganhar_massa => 6-12 reps + 60-120s descanso, performance => compound + 3-5 reps, manter => intermediario
- Para iniciantes use exercicios mais simples (maquinas, halteres). Avancados podem ter livre + tecnicas avancadas
- estimated_duration_min entre 35 e 75
- rest_seconds entre 30 e 180

Retorne SOMENTE JSON valido com este formato exato:
{
  "weekly_split": [
    {
      "day_label": "A" | "B" | "Push" | etc,
      "title": "Peito & Triceps",
      "estimated_duration_min": 60,
      "exercises": [
        { "name": "Supino reto", "muscle_group": "peito", "sets": 4, "reps": "8-10", "rest_seconds": 90, "notes": "opcional" }
      ]
    }
  ]
}

NAO inclua markdown, texto antes/depois, ou comentarios. SO o JSON.`
}
