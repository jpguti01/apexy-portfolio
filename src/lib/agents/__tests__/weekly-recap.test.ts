import { describe, it, expect } from 'vitest';
import { getMarketplaceWeeklyRecapEntries } from '../weekly-recap';

type Fixtures = {
  subscriptions: Array<{ doctor_id: string; status: string; current_period_end: string | null }>;
  approvals: Array<{ doctor_id: string; template_kind: string; status: string }>;
  pendingNow: Array<{ doctor_id: string }>;
  doctors: Array<{
    id: string;
    profile_id: string;
    subscription_tier?: string | null;
    subscription_expires_at?: string | null;
  }>;
  profiles: Array<{ id: string; user_id: string; name: string | null }>;
};

/**
 * Mock query builder: cada método retorna o próprio builder, e o builder
 * é "thenable" (await retorna { data: tableData }). Cobre qualquer chain
 * de any-length, mas precisa de logic pra distinguir queries diferentes
 * na mesma table (pending vs approvals em window).
 */
function makeMockSb(fixtures: Fixtures) {
  return {
    from: (table: string) => {
      const builder = {
        _filters: [] as Array<{ kind: string; col: string; val: unknown }>,
        select(_cols: string) { return builder; },
        eq(col: string, val: unknown) {
          builder._filters.push({ kind: 'eq', col, val });
          return builder;
        },
        gte(col: string, val: unknown) {
          builder._filters.push({ kind: 'gte', col, val });
          return builder;
        },
        is(col: string, val: unknown) {
          builder._filters.push({ kind: 'is', col, val });
          return builder;
        },
        in(_col: string, _vals: unknown[]) { return builder; },
        limit(_n: number) { return builder._promise(); },
        _promise() {
          // Resolve baseado em filtros aplicados
          let data: unknown[] = [];
          if (table === 'doctor_subscriptions') data = fixtures.subscriptions;
          else if (table === 'agent_approvals') {
            // Distingue between pending query (eq status=pending + is archived_at=null)
            // vs window query (gte created_at)
            const isPending = builder._filters.some(
              (f) => f.kind === 'eq' && f.col === 'status' && f.val === 'pending',
            );
            data = isPending ? fixtures.pendingNow : fixtures.approvals;
          } else if (table === 'doctors') data = fixtures.doctors;
          else if (table === 'profiles') data = fixtures.profiles;
          return Promise.resolve({ data });
        },
      };
      // Make terminal calls also work without explicit .limit
      type ThenableBuilder = typeof builder & {
        then?: (resolve: (val: { data: unknown[] }) => void) => Promise<void>;
      };
      const thenable = builder as ThenableBuilder;
      thenable.then = (resolve) => builder._promise().then(resolve);
      return builder;
    },
  };
}

describe('getMarketplaceWeeklyRecapEntries', () => {
  it('returns empty array when no active subscriptions', async () => {
    const sb = makeMockSb({
      subscriptions: [],
      approvals: [],
      pendingNow: [],
      doctors: [],
      profiles: [],
    });
    const entries = await getMarketplaceWeeklyRecapEntries(sb as never);
    expect(entries).toEqual([]);
  });

  it('filters out canceled subscriptions', async () => {
    const futureEnd = new Date(Date.now() + 30 * 86_400_000).toISOString();
    const sb = makeMockSb({
      subscriptions: [
        { doctor_id: 'd1', status: 'canceled', current_period_end: futureEnd },
      ],
      approvals: [],
      pendingNow: [],
      doctors: [],
      profiles: [],
    });
    const entries = await getMarketplaceWeeklyRecapEntries(sb as never);
    expect(entries).toEqual([]);
  });

  it('filters out expired subscriptions', async () => {
    const pastEnd = new Date(Date.now() - 30 * 86_400_000).toISOString();
    const sb = makeMockSb({
      subscriptions: [
        { doctor_id: 'd1', status: 'active', current_period_end: pastEnd },
      ],
      approvals: [],
      pendingNow: [],
      doctors: [],
      profiles: [],
    });
    const entries = await getMarketplaceWeeklyRecapEntries(sb as never);
    expect(entries).toEqual([]);
  });

  it('includes active pro/master doctors without legacy assistant subscription', async () => {
    const futureEnd = new Date(Date.now() + 30 * 86_400_000).toISOString();
    const sb = makeMockSb({
      subscriptions: [],
      approvals: [
        { doctor_id: 'd1', template_kind: 'analise_adesao', status: 'approved' },
      ],
      pendingNow: [],
      doctors: [
        { id: 'd1', profile_id: 'p1', subscription_tier: 'pro', subscription_expires_at: futureEnd },
      ],
      profiles: [{ id: 'p1', user_id: 'u1', name: 'Dra Pro' }],
    });
    const entries = await getMarketplaceWeeklyRecapEntries(sb as never);
    expect(entries).toHaveLength(1);
    expect(entries[0].doctorName).toBe('Dra Pro');
    expect(entries[0].stats.draftsCreated).toBe(1);
    expect(entries[0].shouldSend).toBe(true);
  });

  it('filters out expired pro/master doctors without legacy assistant subscription', async () => {
    const pastEnd = new Date(Date.now() - 30 * 86_400_000).toISOString();
    const sb = makeMockSb({
      subscriptions: [],
      approvals: [
        { doctor_id: 'd1', template_kind: 'analise_adesao', status: 'approved' },
      ],
      pendingNow: [],
      doctors: [
        { id: 'd1', profile_id: 'p1', subscription_tier: 'pro', subscription_expires_at: pastEnd },
      ],
      profiles: [{ id: 'p1', user_id: 'u1', name: 'Dra Pro' }],
    });
    const entries = await getMarketplaceWeeklyRecapEntries(sb as never);
    expect(entries).toEqual([]);
  });

  it('aggregates stats correctly for active doctor', async () => {
    const futureEnd = new Date(Date.now() + 30 * 86_400_000).toISOString();
    const sb = makeMockSb({
      subscriptions: [
        { doctor_id: 'd1', status: 'active', current_period_end: futureEnd },
      ],
      approvals: [
        { doctor_id: 'd1', template_kind: 'cobranca_educada', status: 'sent' },
        { doctor_id: 'd1', template_kind: 'cobranca_educada', status: 'sent' },
        { doctor_id: 'd1', template_kind: 'cobranca_educada', status: 'approved' },
        { doctor_id: 'd1', template_kind: 'reengajamento', status: 'rejected' },
        { doctor_id: 'd1', template_kind: 'reengajamento', status: 'failed' },
      ],
      pendingNow: [],
      doctors: [{ id: 'd1', profile_id: 'p1' }],
      profiles: [{ id: 'p1', user_id: 'u1', name: 'Dra Maria' }],
    });
    const entries = await getMarketplaceWeeklyRecapEntries(sb as never);
    expect(entries).toHaveLength(1);
    const e = entries[0];
    expect(e.doctorName).toBe('Dra Maria');
    expect(e.stats.draftsCreated).toBe(5);
    expect(e.stats.draftsApproved).toBe(3); // sent counta + approved
    expect(e.stats.draftsRejected).toBe(1);
    expect(e.stats.sentCount).toBe(2);
    expect(e.stats.sendFailed).toBe(1);
    expect(e.stats.topAgent).toBe('cobranca_educada');
    expect(e.stats.topAgentCount).toBe(3);
    expect(e.stats.approvalRate).toBe(60);
    expect(e.stats.sendSuccessRate).toBe(67);
    expect(e.shouldSend).toBe(true);
  });

  it('includes pendingNow count separately', async () => {
    const futureEnd = new Date(Date.now() + 30 * 86_400_000).toISOString();
    const sb = makeMockSb({
      subscriptions: [
        { doctor_id: 'd1', status: 'active', current_period_end: futureEnd },
      ],
      approvals: [],
      pendingNow: [
        { doctor_id: 'd1' }, { doctor_id: 'd1' }, { doctor_id: 'd1' },
      ],
      doctors: [{ id: 'd1', profile_id: 'p1' }],
      profiles: [{ id: 'p1', user_id: 'u1', name: 'Dr João' }],
    });
    const entries = await getMarketplaceWeeklyRecapEntries(sb as never);
    expect(entries[0].stats.pendingNow).toBe(3);
    // shouldSend é true mesmo sem draftsCreated, porque tem pending
    expect(entries[0].shouldSend).toBe(true);
  });

  it('sets shouldSend=false when no activity and no pending', async () => {
    const futureEnd = new Date(Date.now() + 30 * 86_400_000).toISOString();
    const sb = makeMockSb({
      subscriptions: [
        { doctor_id: 'd1', status: 'active', current_period_end: futureEnd },
      ],
      approvals: [],
      pendingNow: [],
      doctors: [{ id: 'd1', profile_id: 'p1' }],
      profiles: [{ id: 'p1', user_id: 'u1', name: 'Dra Maria' }],
    });
    const entries = await getMarketplaceWeeklyRecapEntries(sb as never);
    expect(entries).toHaveLength(1);
    expect(entries[0].shouldSend).toBe(false);
  });

  it('fallback nome quando profile.name é null', async () => {
    const futureEnd = new Date(Date.now() + 30 * 86_400_000).toISOString();
    const sb = makeMockSb({
      subscriptions: [
        { doctor_id: 'd1', status: 'trialing', current_period_end: futureEnd },
      ],
      approvals: [{ doctor_id: 'd1', template_kind: 'cobranca_educada', status: 'sent' }],
      pendingNow: [],
      doctors: [{ id: 'd1', profile_id: 'p1' }],
      profiles: [{ id: 'p1', user_id: 'u1', name: null }],
    });
    const entries = await getMarketplaceWeeklyRecapEntries(sb as never);
    expect(entries[0].doctorName).toBe('Profissional');
  });
});
