import { describe, it, expect } from 'vitest';
import { getRecentCheckins } from './get-recent-checkins';
import type { ToolContext } from './types';

function mockSupabase(checkins: unknown[]) {
  return {
    from: () => ({
      select: () => ({
        eq: () => ({
          gte: () => ({
            order: () => ({
              limit: async () => ({ data: checkins, error: null }),
            }),
          }),
        }),
      }),
    }),
  } as never;
}

describe('getRecentCheckins', () => {
  it('retorna lista nos últimos N dias', async () => {
    const ctx: ToolContext = {
      role: 'admin',
      doctorId: null,
      sessionPatientId: 'pat-1',
      supabase: mockSupabase([
        { date: '2026-04-25', weight_kg: 72.5, mood: 'bom', trained: true, sleep_hours: 7, source: 'whatsapp' },
        { date: '2026-04-24', weight_kg: 72.7, mood: 'ok', trained: false, sleep_hours: 6, source: 'app' },
      ]),
    };

    const res = await getRecentCheckins({ patient_id: 'pat-1' }, ctx);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data).toHaveLength(2);
      expect(res.data[0].weightKg).toBe(72.5);
    }
  });

  it('rejeita patient_id fora da session', async () => {
    const ctx: ToolContext = {
      role: 'admin',
      doctorId: null,
      sessionPatientId: 'pat-1',
      supabase: mockSupabase([]),
    };
    const res = await getRecentCheckins({ patient_id: 'pat-OUTRO' }, ctx);
    expect(res.ok).toBe(false);
  });

  it('lista vazia quando sem check-ins', async () => {
    const ctx: ToolContext = {
      role: 'admin',
      doctorId: null,
      sessionPatientId: 'pat-1',
      supabase: mockSupabase([]),
    };
    const res = await getRecentCheckins({ patient_id: 'pat-1' }, ctx);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.data).toEqual([]);
  });
});
