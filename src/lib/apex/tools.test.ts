import { describe, it, expect } from 'vitest'
import { APEX_TOOLS, getToolByName } from './tools'

describe('APEX_TOOLS', () => {
  it('exporta exatamente 7 tools (4 originais + save_fact/forget_fact + buscar_tutorial)', () => {
    expect(APEX_TOOLS).toHaveLength(7)
  })

  it('cada tool tem name, description e input_schema', () => {
    for (const t of APEX_TOOLS) {
      expect(t.name).toBeTruthy()
      expect(t.description).toBeTruthy()
      expect(t.input_schema).toBeTruthy()
    }
  })

  it('nomes esperados estao presentes', () => {
    const names = APEX_TOOLS.map((t) => t.name)
    expect(names).toContain('propose_meal_swap')
    expect(names).toContain('propose_exercise_swap')
    expect(names).toContain('regenerate_plan')
    expect(names).toContain('block_with_upgrade_cta')
    // T15a — Patient Memory tools
    expect(names).toContain('save_fact')
    expect(names).toContain('forget_fact')
    // Academy — discovery tool
    expect(names).toContain('buscar_tutorial')
  })
})

describe('getToolByName', () => {
  it('retorna tool quando existe', () => {
    expect(getToolByName('propose_meal_swap')?.name).toBe('propose_meal_swap')
  })

  it('retorna undefined quando nao existe', () => {
    expect(getToolByName('inexistente')).toBeUndefined()
  })
})
