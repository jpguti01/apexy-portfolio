import { describe, it, expect } from 'vitest';
import { getAgentsAnalytics } from '../analytics';

// Mock supabase com fixtures fixos pra validar agregação
function makeMockSb(fixtures: {
  runs: Array<{ doctor_agent_id: string; status: string; started_at: string; approvals_created: number | null }>;
  approvals: Array<{ template_kind: string; status: string; doctor_id: string; send_error: string | null; created_at: string }>;
  doctorAgents: Array<{ id: string; doctor_id?: string; template_kind: string; enabled: boolean }>;
  subscriptions: Array<{ doctor_id: string; status: string; current_period_end: string | null }>;
  doctors: Array<{
    id: string;
    profile_id: string;
    subscription_tier?: string | null;
    subscription_expires_at?: string | null;
  }>;
  profiles: Array<{ id: string; name: string | null }>;
}) {
  return {
    from: (table: string) => {
      const tableData = (() => {
        if (table === 'agent_runs') return fixtures.runs;
        if (table === 'agent_approvals') return fixtures.approvals;
        if (table === 'doctor_agents') return fixtures.doctorAgents;
        if (table === 'doctor_subscriptions') return fixtures.subscriptions;
        if (table === 'doctors') return fixtures.doctors;
        if (table === 'profiles') return fixtures.profiles;
        return [];
      })();
      return {
        select: () => ({
          gte: () => ({ limit: () => Promise.resolve({ data: tableData }) }),
          eq: () => ({ limit: () => Promise.resolve({ data: tableData }) }),
          in: () => Promise.resolve({ data: tableData }),
          limit: () => Promise.resolve({ data: tableData }),
        }),
      };
    },
  };
}

describe('getAgentsAnalytics', () => {
  it('returns zero stats when no data', async () => {
    const sb = makeMockSb({ runs: [], approvals: [], doctorAgents: [], subscriptions: [], doctors: [], profiles: [] });
    const result = await getAgentsAnalytics(sb as never);
    expect(result.overview.totalAgents).toBe(0);
    expect(result.overview.enabledAgents).toBe(0);
    expect(result.runs).toEqual([]);
    expect(result.approvals).toEqual([]);
    expect(result.recentFailures).toEqual([]);
  });

  it('aggregates runs by template_kind via agent map', async () => {
    const sb = makeMockSb({
      runs: [
        { doctor_agent_id: 'da1', status: 'success', started_at: new Date().toISOString(), approvals_created: 3 },
        { doctor_agent_id: 'da1', status: 'success', started_at: new Date().toISOString(), approvals_created: 2 },
        { doctor_agent_id: 'da1', status: 'failed', started_at: new Date().toISOString(), approvals_created: 0 },
        { doctor_agent_id: 'da2', status: 'success', started_at: new Date().toISOString(), approvals_created: 0 },
      ],
      approvals: [],
      doctorAgents: [
        { id: 'da1', doctor_id: 'd1', template_kind: 'cobranca_educada', enabled: true },
        { id: 'da2', doctor_id: 'd1', template_kind: 'resumo_manha', enabled: true },
      ],
      subscriptions: [],
      doctors: [],
      profiles: [],
    });
    const result = await getAgentsAnalytics(sb as never);
    expect(result.runs).toHaveLength(2);
    const cobranca = result.runs.find((r) => r.template_kind === 'cobranca_educada');
    expect(cobranca?.total).toBe(3);
    expect(cobranca?.success).toBe(2);
    expect(cobranca?.failed).toBe(1);
    expect(cobranca?.success_rate).toBe(67); // 2/3
    expect(cobranca?.approvals_created).toBe(5);
  });

  it('calculates approval and send failure rates', async () => {
    const sb = makeMockSb({
      runs: [],
      approvals: [
        { template_kind: 'cobranca_educada', status: 'sent', doctor_id: 'd1', send_error: null, created_at: new Date().toISOString() },
        { template_kind: 'cobranca_educada', status: 'sent', doctor_id: 'd1', send_error: null, created_at: new Date().toISOString() },
        { template_kind: 'cobranca_educada', status: 'approved', doctor_id: 'd1', send_error: null, created_at: new Date().toISOString() },
        { template_kind: 'cobranca_educada', status: 'rejected', doctor_id: 'd1', send_error: null, created_at: new Date().toISOString() },
        { template_kind: 'cobranca_educada', status: 'failed', doctor_id: 'd1', send_error: 'evolution_failed: 503', created_at: new Date().toISOString() },
      ],
      doctorAgents: [],
      subscriptions: [],
      doctors: [{ id: 'd1', profile_id: 'p1' }],
      profiles: [{ id: 'p1', name: 'Doctor One' }],
    });
    const result = await getAgentsAnalytics(sb as never);
    const ap = result.approvals[0];
    expect(ap.total).toBe(5);
    expect(ap.sent).toBe(2);
    expect(ap.failed).toBe(1);
    // approval_rate = (approved + edited + sent) / total = (1+0+2)/5 = 60%
    expect(ap.approval_rate).toBe(60);
    // send_failure_rate = failed / (sent + failed) = 1/3 = 33%
    expect(ap.send_failure_rate).toBe(33);
  });

  it('returns recent failures sorted by created_at desc', async () => {
    const old = new Date(Date.now() - 5 * 86_400_000).toISOString();
    const recent = new Date().toISOString();
    const sb = makeMockSb({
      runs: [],
      approvals: [
        { template_kind: 'cobranca_educada', status: 'failed', doctor_id: 'd1', send_error: 'old_err', created_at: old },
        { template_kind: 'reengajamento', status: 'failed', doctor_id: 'd1', send_error: 'recent_err', created_at: recent },
      ],
      doctorAgents: [],
      subscriptions: [],
      doctors: [{ id: 'd1', profile_id: 'p1' }],
      profiles: [{ id: 'p1', name: 'Doctor One' }],
    });
    const result = await getAgentsAnalytics(sb as never);
    expect(result.recentFailures[0].send_error).toBe('recent_err');
    expect(result.recentFailures[1].send_error).toBe('old_err');
  });

  it('counts active agent subscribers from legacy assistant subscriptions', async () => {
    const futureEnd = new Date(Date.now() + 30 * 86_400_000).toISOString();
    const pastEnd = new Date(Date.now() - 30 * 86_400_000).toISOString();
    const sb = makeMockSb({
      runs: [],
      approvals: [],
      doctorAgents: [],
      subscriptions: [
        { doctor_id: 'd1', status: 'active', current_period_end: futureEnd },
        { doctor_id: 'd2', status: 'canceled', current_period_end: futureEnd },
        { doctor_id: 'd3', status: 'active', current_period_end: pastEnd }, // expirou
        { doctor_id: 'd4', status: 'trialing', current_period_end: futureEnd },
      ],
      doctors: [],
      profiles: [],
    });
    const result = await getAgentsAnalytics(sb as never);
    expect(result.overview.totalAgentSubscribers).toBe(2); // d1 + d4
  });

  it('counts pro/master doctors as agent subscribers without legacy assistant', async () => {
    const futureEnd = new Date(Date.now() + 30 * 86_400_000).toISOString();
    const pastEnd = new Date(Date.now() - 30 * 86_400_000).toISOString();
    const sb = makeMockSb({
      runs: [],
      approvals: [],
      doctorAgents: [
        { id: 'da1', doctor_id: 'd1', template_kind: 'analise_adesao', enabled: true },
        { id: 'da2', doctor_id: 'd1', template_kind: 'reengajamento', enabled: false },
        { id: 'da3', doctor_id: 'd2', template_kind: 'cobranca_educada', enabled: true },
      ],
      subscriptions: [],
      doctors: [
        { id: 'd1', profile_id: 'p1', subscription_tier: 'pro', subscription_expires_at: futureEnd },
        { id: 'd2', profile_id: 'p2', subscription_tier: 'master', subscription_expires_at: null },
        { id: 'd3', profile_id: 'p3', subscription_tier: 'pro', subscription_expires_at: pastEnd },
        { id: 'd4', profile_id: 'p4', subscription_tier: 'free', subscription_expires_at: null },
      ],
      profiles: [],
    });
    const result = await getAgentsAnalytics(sb as never);
    expect(result.overview.totalAgentSubscribers).toBe(2); // active pro + master
    expect(result.overview.totalDoctors).toBe(2); // d1 and d2, not one per agent
  });
});
