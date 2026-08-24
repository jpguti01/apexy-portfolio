import { describe, it, expect } from 'vitest';
import { recalcOneDoctor } from '../recalc';

// Mock do Supabase: stub mínimo
function makeFakeSupabase() {
  const updates: any[] = [];
  const historyInserts: any[] = [];
  const notifications: any[] = [];

  return {
    updates,
    historyInserts,
    notifications,
    client: {
      from(table: string) {
        if (table === 'doctors') {
          return {
            update: (data: any) => ({
              eq: () => {
                updates.push(data);
                return { error: null };
              },
            }),
          };
        }
        if (table === 'doctor_trust_tier_history') {
          return {
            insert: (data: any) => {
              historyInserts.push(data);
              return { error: null };
            },
          };
        }
        if (table === 'notifications') {
          return {
            insert: (data: any) => {
              notifications.push(data);
              return { error: null };
            },
          };
        }
        if (table === 'profiles') {
          // notifyTierChange resolveSystemActor lookup — return a fake admin id different from profile_id
          return {
            select: () => ({
              eq: () => ({
                neq: () => ({
                  limit: () => ({
                    maybeSingle: () => Promise.resolve({ data: { id: 'system-admin-id' } }),
                  }),
                }),
              }),
            }),
          };
        }
        return {} as any;
      },
    },
  };
}

describe('recalcOneDoctor', () => {
  it('upgrade writes history + notification + update', async () => {
    const fake = makeFakeSupabase();

    const result = await recalcOneDoctor({
      supabase: fake.client as any,
      currentDoctor: {
        id: 'd1',
        profile_id: 'p1',
        trust_tier: 'bronze',
        trust_evaluation_fail_streak: 0,
      },
      evaluatedTier: 'silver',
      snapshot: {} as any,
    });

    expect(result.changed).toBe(true);
    expect(result.newTier).toBe('silver');
    expect(fake.updates).toHaveLength(1);
    expect(fake.updates[0].trust_tier).toBe('silver');
    expect(fake.historyInserts).toHaveLength(1);
    expect(fake.historyInserts[0].to_tier).toBe('silver');
    expect(fake.notifications).toHaveLength(1);
  });

  it('stable does not write history, only updates snapshot', async () => {
    const fake = makeFakeSupabase();

    const result = await recalcOneDoctor({
      supabase: fake.client as any,
      currentDoctor: {
        id: 'd1',
        profile_id: 'p1',
        trust_tier: 'silver',
        trust_evaluation_fail_streak: 0,
      },
      evaluatedTier: 'silver',
      snapshot: {} as any,
    });

    expect(result.changed).toBe(false);
    expect(fake.updates).toHaveLength(1); // snapshot sempre atualiza
    expect(fake.historyInserts).toHaveLength(0);
    expect(fake.notifications).toHaveLength(0);
  });

  it('downgrade writes history but no notification', async () => {
    const fake = makeFakeSupabase();

    const result = await recalcOneDoctor({
      supabase: fake.client as any,
      currentDoctor: {
        id: 'd1',
        profile_id: 'p1',
        trust_tier: 'gold',
        trust_evaluation_fail_streak: 2, // 3 strikes triggers downgrade
      },
      evaluatedTier: 'silver',
      snapshot: {} as any,
    });

    expect(result.changed).toBe(true);
    expect(result.newTier).toBe('silver');
    expect(fake.historyInserts).toHaveLength(1);
    expect(fake.notifications).toHaveLength(0); // sem notificação de downgrade
  });
});
