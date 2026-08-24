import { createHash } from 'node:crypto'

export type Signature = {
  sex: 'M' | 'F' | 'outro'
  age_band: '18-29' | '30-44' | '45-59' | '60+'
  bmi_band: 'abaixo' | 'normal' | 'sobrepeso' | 'obeso_I' | 'obeso_II_plus'
  goal: 'emagrecer' | 'ganhar_massa' | 'manter' | 'performance'
  diet_restriction:
    | 'nenhuma' | 'vegetariana' | 'vegana' | 'sem_gluten' | 'sem_lactose' | 'multiplo'
  training_level: 'iniciante' | 'intermediario' | 'avancado'
  training_days: '2-3' | '4-5' | '6-7'
}

export type SignatureInput = {
  sex: string | null
  birth_date: string | null
  height_cm: number | null
  current_weight_kg: number | null
  nutrition_goal: string | null
  dietary_restrictions: string[] | null
  activity_level: string | null
  training_days_per_week: number | null
}

function calcAge(birthDate: string): number {
  const d = new Date(birthDate)
  return Math.floor((Date.now() - d.getTime()) / (365.25 * 24 * 3600 * 1000))
}

function bandSex(s: string | null): Signature['sex'] {
  if (s === 'M' || s === 'F') return s
  return 'outro'
}

function bandAge(birth: string | null): Signature['age_band'] {
  if (!birth) return '30-44'
  const age = calcAge(birth)
  if (age < 30) return '18-29'
  if (age < 45) return '30-44'
  if (age < 60) return '45-59'
  return '60+'
}

function bandBmi(weight: number | null, height: number | null): Signature['bmi_band'] {
  if (!weight || !height) return 'normal'
  const bmi = weight / Math.pow(height / 100, 2)
  if (bmi < 18.5) return 'abaixo'
  if (bmi < 25) return 'normal'
  if (bmi < 30) return 'sobrepeso'
  if (bmi < 35) return 'obeso_I'
  return 'obeso_II_plus'
}

function bandGoal(goal: string | null): Signature['goal'] {
  if (goal === 'bulking' || goal === 'ganhar_massa') return 'ganhar_massa'
  if (goal === 'maintenance' || goal === 'food_reeducation' || goal === 'manter') return 'manter'
  if (goal === 'recomposition' || goal === 'performance') return 'performance'
  if (goal === 'cutting' || goal === 'emagrecer') return 'emagrecer'
  return 'emagrecer'
}

function bandDiet(restrictions: string[] | null): Signature['diet_restriction'] {
  if (!restrictions || restrictions.length === 0) return 'nenhuma'
  if (restrictions.length > 1) return 'multiplo'
  const r = restrictions[0]
  if (r === 'vegetariana' || r === 'vegana' || r === 'sem_gluten' || r === 'sem_lactose') {
    return r
  }
  return 'nenhuma'
}

function bandTrainingLevel(activity: string | null): Signature['training_level'] {
  if (activity === 'avancado') return 'avancado'
  if (activity === 'moderado') return 'intermediario'
  return 'iniciante'
}

function bandTrainingDays(days: number | null): Signature['training_days'] {
  const d = days ?? 0
  if (d <= 3) return '2-3'
  if (d <= 5) return '4-5'
  return '6-7'
}

export function computeSignature(input: SignatureInput): Signature {
  return {
    sex: bandSex(input.sex),
    age_band: bandAge(input.birth_date),
    bmi_band: bandBmi(input.current_weight_kg, input.height_cm),
    goal: bandGoal(input.nutrition_goal),
    diet_restriction: bandDiet(input.dietary_restrictions),
    training_level: bandTrainingLevel(input.activity_level),
    training_days: bandTrainingDays(input.training_days_per_week),
  }
}

export function hashSignature(sig: Signature): string {
  const canonical = [
    sig.sex, sig.age_band, sig.bmi_band, sig.goal,
    sig.diet_restriction, sig.training_level, sig.training_days,
  ].join('|')
  return createHash('sha256').update(canonical).digest('hex')
}
