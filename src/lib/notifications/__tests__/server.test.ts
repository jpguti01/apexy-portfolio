import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createNotification } from '../server'

const insertSpy = vi.fn()
const fromSpy = vi.fn(() => ({ insert: insertSpy }))

vi.mock('@/lib/supabase/server', () => ({
  createAdminClient: vi.fn(() => ({ from: fromSpy })),
}))

describe('createNotification', () => {
  beforeEach(() => {
    insertSpy.mockReset()
    fromSpy.mockClear()
    insertSpy.mockResolvedValue({ data: null, error: null })
  })

  it('insere com campos obrigatórios + nulls nos opcionais', async () => {
    await createNotification({
      userId: 'u1',
      category: 'payment',
      title: 'Pagamento aprovado',
    })
    expect(fromSpy).toHaveBeenCalledWith('notification_feed')
    expect(insertSpy).toHaveBeenCalledWith(expect.objectContaining({
      user_id: 'u1',
      category: 'payment',
      title: 'Pagamento aprovado',
      body: null,
      href: null,
      icon: null,
      profile_id: null,
    }))
  })

  it('preserva todos os campos opcionais quando fornecidos', async () => {
    await createNotification({
      userId: 'u1',
      profileId: 'p1',
      category: 'achievement',
      title: 'Nova conquista!',
      body: 'Você desbloqueou 1000 calorias',
      href: '/conquistas',
      icon: 'Trophy',
    })
    expect(insertSpy).toHaveBeenCalledWith({
      user_id: 'u1',
      profile_id: 'p1',
      category: 'achievement',
      title: 'Nova conquista!',
      body: 'Você desbloqueou 1000 calorias',
      href: '/conquistas',
      icon: 'Trophy',
    })
  })

  it('rejeita categoria inválida com erro de runtime', async () => {
    await expect(createNotification({
      userId: 'u1',
      // @ts-expect-error testing runtime check
      category: 'bogus',
      title: 't',
    })).rejects.toThrow(/categoria inválida/i)
    expect(insertSpy).not.toHaveBeenCalled()
  })

  it('propaga erro do Supabase preservando code/details/hint', async () => {
    insertSpy.mockResolvedValueOnce({
      data: null,
      error: {
        message: 'unique violation',
        code: '23505',
        details: 'Key (id)=(abc) already exists.',
        hint: 'consider upsert',
      },
    })
    await expect(createNotification({
      userId: 'u1',
      category: 'system',
      title: 't',
    })).rejects.toMatchObject({
      name: 'NotificationFeedError',
      message: expect.stringContaining('unique violation'),
      code: '23505',
      details: expect.stringContaining('already exists'),
      hint: 'consider upsert',
    })
  })
})
