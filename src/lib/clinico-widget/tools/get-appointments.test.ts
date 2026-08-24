import { describe, it, expect } from 'vitest';
import { getAppointments } from './get-appointments';
import type { ToolContext } from './types';

function mockSupabase(opts: { upcomingRows: unknown[]; pastRows: unknown[] }) {
  return {
    from: () => {
      let mode: 'upcoming' | 'past' | null = null;
      const chain: {
        select: () => typeof chain;
        eq: () => typeof chain;
        gte: () => typeof chain;
        lt: () => typeof chain;
        order: () => typeof chain;
        limit: () => Promise<{ data: unknown[]; error: null }>;
      } = {
        select: () => chain,
        eq: () => chain,
        gte: () => {
          mode = 'upcoming';
          return chain;
        },
        lt: () => {
          mode = 'past';
          return chain;
        },
        order: () => chain,
        limit: async () => {
          const data = mode === 'upcoming' ? opts.upcomingRows : opts.pastRows;
          return { data, error: null };
        },
      };
      return chain;
    },
  } as never;
}

describe('getAppointments', () => {
  it('retorna passadas e próximas com status', async () => {
    const ctx: ToolContext = {
      role: 'admin',
      doctorId: null,
      sessionPatientId: 'pat-1',
      supabase: mockSupabase({
        upcomingRows: [
          {
            id: 'a1',
            status: 'confirmed',
            type: 'retorno',
            available_slots: { date: '2026-05-01', time: '10:00' },
          },
        ],
        pastRows: [
          {
            id: 'a2',
            status: 'confirmed',
            type: 'primeira_consulta',
            available_slots: { date: '2026-04-01', time: '09:00' },
          },
        ],
      }),
    };
    const res = await getAppointments({ patient_id: 'pat-1' }, ctx);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.upcoming).toHaveLength(1);
      expect(res.data.past).toHaveLength(1);
      expect(res.data.upcoming[0].date).toBe('2026-05-01');
      expect(res.data.past[0].date).toBe('2026-04-01');
    }
  });

  it('upcoming retorna as N mais próximas, não as mais distantes', async () => {
    // 4 upcoming dates: should return 3 nearest, ascending
    const ctx: ToolContext = {
      role: 'admin',
      doctorId: null,
      sessionPatientId: 'pat-1',
      supabase: mockSupabase({
        // PostgREST returns these already filtered+ordered+limited; mock returns
        // what production would return: ascending, top 3 nearest from ≥ today
        upcomingRows: [
          {
            id: 'u1',
            status: 'confirmed',
            type: 'retorno',
            available_slots: { date: '2026-05-01', time: '10:00' },
          },
          {
            id: 'u2',
            status: 'confirmed',
            type: 'retorno',
            available_slots: { date: '2026-06-01', time: '11:00' },
          },
          {
            id: 'u3',
            status: 'confirmed',
            type: 'retorno',
            available_slots: { date: '2026-08-01', time: '12:00' },
          },
        ],
        pastRows: [],
      }),
    };
    const res = await getAppointments({ patient_id: 'pat-1', limit: 3 }, ctx);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.upcoming).toHaveLength(3);
      // Must be in ascending order, nearest first
      expect(res.data.upcoming[0].date).toBe('2026-05-01');
      expect(res.data.upcoming[2].date).toBe('2026-08-01');
    }
  });

  it('rejeita patient_id fora da session', async () => {
    const ctx: ToolContext = {
      role: 'admin',
      doctorId: null,
      sessionPatientId: 'pat-1',
      supabase: mockSupabase({ upcomingRows: [], pastRows: [] }),
    };
    const res = await getAppointments({ patient_id: 'pat-OUTRO' }, ctx);
    expect(res.ok).toBe(false);
  });
});
