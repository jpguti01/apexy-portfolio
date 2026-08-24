import { describe, it, expect } from 'vitest'
import { computeSignature, hashSignature, type Signature } from './signature'

describe('computeSignature', () => {
  it('mapeia patient row pra signature', () => {
    const sig = computeSignature({
      sex: 'M',
      birth_date: '1995-01-01',
      height_cm: 178,
      current_weight_kg: 78,
      nutrition_goal: 'emagrecer',
      dietary_restrictions: [],
      activity_level: 'moderado',
      training_days_per_week: 4,
    })
    expect(sig).toEqual({
      sex: 'M',
      age_band: '30-44',
      bmi_band: 'normal',
      goal: 'emagrecer',
      diet_restriction: 'nenhuma',
      training_level: 'intermediario',
      training_days: '4-5',
    })
  })

  it('vegano + sem_gluten -> multiplo', () => {
    const sig = computeSignature({
      sex: 'F',
      birth_date: '1990-06-15',
      height_cm: 165,
      current_weight_kg: 60,
      nutrition_goal: 'manter',
      dietary_restrictions: ['vegana', 'sem_gluten'],
      activity_level: 'leve',
      training_days_per_week: 2,
    })
    expect(sig.diet_restriction).toBe('multiplo')
  })

  it('mapeia metas atuais do onboarding para bandas de plano', () => {
    expect(computeSignature({
      sex: 'M',
      birth_date: '1995-01-01',
      height_cm: 178,
      current_weight_kg: 78,
      nutrition_goal: 'bulking',
      dietary_restrictions: [],
      activity_level: 'moderado',
      training_days_per_week: 4,
    }).goal).toBe('ganhar_massa')

    expect(computeSignature({
      sex: 'M',
      birth_date: '1995-01-01',
      height_cm: 178,
      current_weight_kg: 78,
      nutrition_goal: 'food_reeducation',
      dietary_restrictions: [],
      activity_level: 'moderado',
      training_days_per_week: 4,
    }).goal).toBe('manter')
  })

  it('bmi acima de 35 -> obeso_II_plus', () => {
    const sig = computeSignature({
      sex: 'M',
      birth_date: '1988-01-01',
      height_cm: 170,
      current_weight_kg: 110,
      nutrition_goal: 'emagrecer',
      dietary_restrictions: [],
      activity_level: 'sedentario',
      training_days_per_week: 0,
    })
    expect(sig.bmi_band).toBe('obeso_II_plus')
    expect(sig.training_days).toBe('2-3')
  })
})

describe('hashSignature', () => {
  it('eh deterministico', () => {
    const sig: Signature = {
      sex: 'M',
      age_band: '18-29',
      bmi_band: 'normal',
      goal: 'ganhar_massa',
      diet_restriction: 'nenhuma',
      training_level: 'iniciante',
      training_days: '4-5',
    }
    expect(hashSignature(sig)).toBe(hashSignature(sig))
  })
  it('hashes diferem entre signatures diferentes', () => {
    const a = hashSignature({
      sex: 'M', age_band: '18-29', bmi_band: 'normal',
      goal: 'ganhar_massa', diet_restriction: 'nenhuma',
      training_level: 'iniciante', training_days: '4-5',
    })
    const b = hashSignature({
      sex: 'F', age_band: '18-29', bmi_band: 'normal',
      goal: 'ganhar_massa', diet_restriction: 'nenhuma',
      training_level: 'iniciante', training_days: '4-5',
    })
    expect(a).not.toBe(b)
  })
})
