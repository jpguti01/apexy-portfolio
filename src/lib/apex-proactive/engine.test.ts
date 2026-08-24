// src/lib/apex-proactive/engine.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import { createApexEvent, __test_reset_clock, __test_set_clock } from './engine';

type Counts = { events: number; whatsappLast7d: number; whatsappLast24h: number; autonomousLast24h: number };
type FakeDb = {
  event_exists_recent: boolean;
  insert_ok: boolean;
  counts: Counts;
  inserted?: Record<string, unknown>;
};

function fakeSupabase(db: FakeDb) {
  // dedup query: .select('id').eq().eq().gte().limit(1) -> awaitable { data, error }
  const dedupBuilder = {
    eq: () => dedupBuilder,
    gte: () => dedupBuilder,
    limit: (_n: number) =>
      Promise.resolve({
        data: db.event_exists_recent ? [{ id: 'x' }] : [],
        error: null,
      }),
  };

  // count query: .select('id', { count, head }).eq().contains().gte() -> awaitable { count, error }
  const makeCountBuilder = (getCount: () => number) => {
    const builder: {
      eq: () => typeof builder;
      contains: () => typeof builder;
      gte: () => typeof builder;
      then: (resolve: (r: { count: number; error: null }) => unknown) => unknown;
    } = {
      eq: () => builder,
      contains: () => builder,
      gte: () => builder,
      then: (resolve) => resolve({ count: getCount(), error: null }),
    };
    return builder;
  };

  let weekCallDone = false;

  return {
    from(table: string) {
      return {
        select: (
          _cols?: string,
          opts?: { count?: 'exact'; head?: boolean },
        ) => {
          if (opts?.head && opts?.count === 'exact') {
            if (table === 'apex_proactive_events') {
              if (!weekCallDone) {
                weekCallDone = true;
                return makeCountBuilder(() => db.counts.whatsappLast7d);
              }
              return makeCountBuilder(() => db.counts.whatsappLast24h);
            }
            if (table === 'apex_proactive_actions') {
              return makeCountBuilder(() => db.counts.autonomousLast24h);
            }
          }
          // dedup path
          return dedupBuilder;
        },
        insert: (row: Record<string, unknown>) => ({
          select: (_cols?: string) => ({
            single: async () => {
              if (!db.insert_ok) return { data: null, error: { message: 'insert blocked' } };
              db.inserted = row;
              return { data: { id: 'ev-1' }, error: null };
            },
          }),
        }),
      };
    },
  } as unknown as import('@supabase/supabase-js').SupabaseClient;
}

describe('engine.createApexEvent', () => {
  beforeEach(() => __test_reset_clock());

  it('dedup: skip se evento mesmo trigger ja existe na janela', async () => {
    const db: FakeDb = {
      event_exists_recent: true,
      insert_ok: true,
      counts: { events: 0, whatsappLast7d: 0, whatsappLast24h: 0, autonomousLast24h: 0 },
    };
    const res = await createApexEvent(fakeSupabase(db), {
      patientId: 'p1',
      profileName: 'Joao',
      tier: 'pro',
      triggerType: 'morning_briefing',
      payload: { trainingName: 'A', highlightMeal: 'almoco' },
      dedupWindowHours: 24,
    });
    expect(res.status).toBe('skipped');
    expect(res.reason).toBe('dedup');
  });

  it('skip se patient tem opt-out in-app', async () => {
    const db: FakeDb = {
      event_exists_recent: false,
      insert_ok: true,
      counts: { events: 0, whatsappLast7d: 0, whatsappLast24h: 0, autonomousLast24h: 0 },
    };
    const res = await createApexEvent(fakeSupabase(db), {
      patientId: 'p1',
      profileName: 'Joao',
      tier: 'free',
      triggerType: 'morning_briefing',
      payload: { trainingName: 'A', highlightMeal: 'almoco' },
      preferences: {
        inapp_enabled: false,
        email_enabled: true,
        whatsapp_enabled: true,
        timezone: 'America/Sao_Paulo',
        quiet_hours_start: '22:00',
        quiet_hours_end: '07:00',
      },
    });
    expect(res.status).toBe('skipped');
    expect(res.reason).toBe('opt_out');
  });

  it('filtra whatsapp quando ja bateu weekly cap do Pro mas mantem inapp', async () => {
    const db: FakeDb = {
      event_exists_recent: false,
      insert_ok: true,
      counts: { events: 0, whatsappLast7d: 3, whatsappLast24h: 0, autonomousLast24h: 0 },
    };
    const res = await createApexEvent(fakeSupabase(db), {
      patientId: 'p1',
      profileName: 'Joao',
      tier: 'pro',
      triggerType: 'missed_checkin_2d',
      payload: {},
    });
    expect(res.status).toBe('delivered');
    expect(db.inserted?.channels as string[]).toEqual(['inapp']);
  });

  it('cria evento com title/body interpolados e insere com severity+surface corretos', async () => {
    const db: FakeDb = {
      event_exists_recent: false,
      insert_ok: true,
      counts: { events: 0, whatsappLast7d: 0, whatsappLast24h: 0, autonomousLast24h: 0 },
    };
    const res = await createApexEvent(fakeSupabase(db), {
      patientId: 'p1',
      profileName: 'Joao',
      tier: 'free',
      triggerType: 'morning_briefing',
      payload: { trainingName: 'Treino B', highlightMeal: 'almoco' },
    });
    expect(res.status).toBe('delivered');
    expect(db.inserted?.body as string).toContain('Joao');
    expect(db.inserted?.body as string).toContain('Treino B');
    expect(db.inserted?.severity).toBe('info');
    expect(db.inserted?.surface).toBe('card');
  });

  it('quiet hours 23h SP + free morning_briefing -> delivered (inapp ignora quiet)', async () => {
    // 2026-04-24T02:00:00Z = 23:00 em America/Sao_Paulo (UTC-3)
    __test_set_clock(new Date('2026-04-24T02:00:00Z'));
    const db: FakeDb = {
      event_exists_recent: false,
      insert_ok: true,
      counts: { events: 0, whatsappLast7d: 0, whatsappLast24h: 0, autonomousLast24h: 0 },
    };
    const res = await createApexEvent(fakeSupabase(db), {
      patientId: 'p1',
      profileName: 'Joao',
      tier: 'free',
      triggerType: 'morning_briefing',
      payload: { trainingName: 'A', highlightMeal: 'almoco' },
      preferences: {
        inapp_enabled: true,
        email_enabled: true,
        whatsapp_enabled: true,
        timezone: 'America/Sao_Paulo',
        quiet_hours_start: '22:00',
        quiet_hours_end: '07:00',
      },
    });
    expect(res.status).toBe('delivered');
    expect(db.inserted?.status).toBe('delivered');
    expect(db.inserted?.delivered_at).not.toBeNull();
    expect(db.inserted?.channels as string[]).toEqual(['inapp']);
  });

  it('quiet hours 23h SP + pro missed_checkin_2d -> pending, scheduled_at proxima 07h', async () => {
    // 23:00 SP -> proxima saida da janela 07:00 do dia seguinte (8h adiante).
    __test_set_clock(new Date('2026-04-24T02:00:00Z'));
    const db: FakeDb = {
      event_exists_recent: false,
      insert_ok: true,
      counts: { events: 0, whatsappLast7d: 0, whatsappLast24h: 0, autonomousLast24h: 0 },
    };
    const res = await createApexEvent(fakeSupabase(db), {
      patientId: 'p1',
      profileName: 'Joao',
      tier: 'pro',
      triggerType: 'missed_checkin_2d',
      payload: {},
      preferences: {
        inapp_enabled: true,
        email_enabled: true,
        whatsapp_enabled: true,
        timezone: 'America/Sao_Paulo',
        quiet_hours_start: '22:00',
        quiet_hours_end: '07:00',
      },
    });
    expect(res.status).toBe('pending');
    expect(db.inserted?.status).toBe('pending');
    expect(db.inserted?.delivered_at).toBeNull();
    expect(db.inserted?.channels as string[]).toEqual(['inapp', 'whatsapp']);
    // 23:00 SP -> proxima 07:00 SP eh 8h depois (10:00 UTC)
    const scheduled = new Date(db.inserted?.scheduled_at as string);
    expect(scheduled.toISOString()).toBe('2026-04-24T10:00:00.000Z');
  });

  it('fora de quiet hours + pro missed_checkin_2d -> pending, scheduled_at proximo de agora', async () => {
    // 2026-04-24T13:00:00Z = 10:00 SP (fora da janela 22-07).
    const fixed = new Date('2026-04-24T13:00:00Z');
    __test_set_clock(fixed);
    const db: FakeDb = {
      event_exists_recent: false,
      insert_ok: true,
      counts: { events: 0, whatsappLast7d: 0, whatsappLast24h: 0, autonomousLast24h: 0 },
    };
    const res = await createApexEvent(fakeSupabase(db), {
      patientId: 'p1',
      profileName: 'Joao',
      tier: 'pro',
      triggerType: 'missed_checkin_2d',
      payload: {},
      preferences: {
        inapp_enabled: true,
        email_enabled: true,
        whatsapp_enabled: true,
        timezone: 'America/Sao_Paulo',
        quiet_hours_start: '22:00',
        quiet_hours_end: '07:00',
      },
    });
    expect(res.status).toBe('pending');
    expect(db.inserted?.status).toBe('pending');
    expect(db.inserted?.delivered_at).toBeNull();
    expect(db.inserted?.channels as string[]).toEqual(['inapp', 'whatsapp']);
    expect(db.inserted?.scheduled_at).toBe(fixed.toISOString());
  });
});
