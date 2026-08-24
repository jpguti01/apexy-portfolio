import { describe, it, expect, vi } from 'vitest'
import { lookupTemplate, upsertTemplate, countTemplates } from './template-cache'

const makeSupabase = (overrides: Record<string, unknown> = {}) => {
  const chain = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    is: vi.fn().mockReturnThis(),
    single: vi.fn(),
    maybeSingle: vi.fn(),
    insert: vi.fn().mockReturnThis(),
    upsert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    head: false,
    count: 0,
    ...overrides,
  }
  return {
    from: vi.fn().mockReturnValue(chain),
    _chain: chain,
  }
}

describe('lookupTemplate', () => {
  it('retorna null quando nao acha', async () => {
    const sb = makeSupabase()
    sb._chain.maybeSingle.mockResolvedValue({ data: null, error: null })
    const result = await lookupTemplate(sb as any, 'nutrition', 'v1', 'hashabc')
    expect(result).toBeNull()
  })

  it('retorna payload e incrementa usage_count quando acha', async () => {
    const sb = makeSupabase()
    sb._chain.maybeSingle.mockResolvedValue({
      data: { id: 'tmpl-1', payload: { meals: [] }, usage_count: 5 },
      error: null,
    })
    sb._chain.update.mockReturnThis()
    sb._chain.eq.mockReturnThis()
    const result = await lookupTemplate(sb as any, 'nutrition', 'v1', 'hashabc')
    expect(result).toEqual({ id: 'tmpl-1', payload: { meals: [] }, usage_count: 5 })
    expect(sb._chain.update).toHaveBeenCalled()
  })
})

describe('countTemplates', () => {
  it('retorna count', async () => {
    const sb = makeSupabase()
    sb._chain.select.mockReturnThis()
    sb._chain.eq.mockReturnThis()
    sb._chain.eq = vi.fn().mockImplementation(() => {
      const nextChain = { ...sb._chain }
      nextChain.eq = vi.fn().mockResolvedValue({ count: 42, error: null })
      return nextChain
    })
    const n = await countTemplates(sb as any, 'nutrition')
    expect(n).toBe(42)
  })
})

describe('upsertTemplate', () => {
  it('insere com ON CONFLICT do update', async () => {
    const sb = makeSupabase()
    sb._chain.upsert.mockReturnThis()
    sb._chain.select.mockReturnThis()
    sb._chain.single.mockResolvedValue({
      data: { id: 'tmpl-2', payload: { meals: [] } },
      error: null,
    })
    const result = await upsertTemplate(sb as any, {
      kind: 'nutrition',
      signature_hash: 'h',
      signature_data: { sex: 'M' },
      payload: { meals: [] },
      ai_model: 'claude-sonnet-4-6',
      ai_prompt_ver: 'v1',
    })
    expect(result.id).toBe('tmpl-2')
    expect(sb._chain.upsert).toHaveBeenCalled()
  })
})
