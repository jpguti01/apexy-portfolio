import { describe, it, expect } from 'vitest';
import { getActivePlan } from './get-active-plan';
import type { ToolContext } from './types';

function mockSupabase(plans: unknown[], meals: unknown[]) {
  return {
    from: (table: string) => {
      if (table === 'nutrition_plans') {
        return {
          select: () => ({
            eq: () => ({
              lte: () => ({
                or: () => ({
                  order: () => ({
                    limit: async () => ({ data: plans, error: null }),
                  }),
                }),
              }),
            }),
          }),
        };
      }
      // nutrition_plan_meals
      return {
        select: () => ({
          eq: () => ({
            order: async () => ({ data: meals, error: null }),
          }),
        }),
      };
    },
  } as never;
}

describe('getActivePlan', () => {
  it('retorna plano vigente com refeições', async () => {
    const ctx: ToolContext = {
      role: 'admin',
      doctorId: null,
      sessionPatientId: 'pat-1',
      supabase: mockSupabase(
        [{ id: 'plan-1', title: 'Cutting Q2', valid_from: '2026-04-01', valid_until: '2026-06-30' }],
        [
          { meal_type: 'cafe_manha', time: '07:00', foods_json: [{ name: 'aveia' }] },
          { meal_type: 'almoco', time: '12:00', foods_json: [{ name: 'frango' }] },
        ],
      ),
    };
    const res = await getActivePlan({ patient_id: 'pat-1' }, ctx);
    expect(res.ok).toBe(true);
    if (res.ok && res.data) {
      expect(res.data.title).toBe('Cutting Q2');
      expect(res.data.meals).toHaveLength(2);
    }
  });

  it('retorna null sem plano vigente', async () => {
    const ctx: ToolContext = {
      role: 'admin',
      doctorId: null,
      sessionPatientId: 'pat-1',
      supabase: mockSupabase([], []),
    };
    const res = await getActivePlan({ patient_id: 'pat-1' }, ctx);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.data).toBeNull();
  });

  it('rejeita patient_id fora da session', async () => {
    const ctx: ToolContext = {
      role: 'admin',
      doctorId: null,
      sessionPatientId: 'pat-1',
      supabase: mockSupabase([], []),
    };
    const res = await getActivePlan({ patient_id: 'pat-OUTRO' }, ctx);
    expect(res.ok).toBe(false);
  });
});
