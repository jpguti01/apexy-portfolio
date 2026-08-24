import { describe, expect, it } from 'vitest';
import { radarOportunidadeRunner } from '../radar-oportunidade';
import { campanhasInteligentesRunner } from '../campanhas-inteligentes';
import { copilotoAprovacoesRunner } from '../copiloto-aprovacoes';

type PendingApprovalRow = {
  id?: string;
  doctor_id: string;
  patient_id?: string | null;
  template_kind: string;
  status: string;
  kind?: string;
  context_summary?: string | null;
  draft_text?: string | null;
  created_at?: string;
  expires_at?: string;
};

type FakeDb = {
  patients?: unknown[];
  checkins?: unknown[];
  plans?: unknown[];
  appointments?: unknown[];
  posts?: unknown[];
  approvals?: PendingApprovalRow[];
  insertedApprovals: Record<string, unknown>[];
};

function daysAgo(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

function daysAhead(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toISOString();
}

function dateDaysAgo(days: number): string {
  return daysAgo(days).slice(0, 10);
}

function dateDaysAhead(days: number): string {
  return daysAhead(days).slice(0, 10);
}

function makeFakeSb(db: FakeDb) {
  return {
    from: (table: string) => {
      if (table === 'patients') {
        return {
          select: () => ({
            eq: () => Promise.resolve({ data: db.patients ?? [] }),
          }),
        };
      }

      if (table === 'daily_checkins') {
        return {
          select: () => ({
            in: () => ({
              gte: () => Promise.resolve({ data: db.checkins ?? [] }),
            }),
          }),
        };
      }

      if (table === 'nutrition_plans') {
        return {
          select: () => ({
            eq: () => ({
              not: () => ({
                lte: () => Promise.resolve({ data: db.plans ?? [] }),
              }),
            }),
          }),
        };
      }

      if (table === 'appointments') {
        return {
          select: () => ({
            eq: () => ({
              gte: () => Promise.resolve({ data: db.appointments ?? [] }),
            }),
          }),
        };
      }

      if (table === 'doctor_blog_posts') {
        return {
          select: () => ({
            eq: () => ({
              order: () => ({
                limit: () => Promise.resolve({ data: db.posts ?? [] }),
              }),
            }),
          }),
        };
      }

      if (table === 'agent_approvals') {
        return {
          select: () => {
            const filters: Record<string, unknown> = {};
            const chain = {
              eq: (column: string, value: unknown) => {
                filters[column] = value;
                return chain;
              },
              order: () => Promise.resolve({ data: approvalRows(db, filters) }),
              limit: () => Promise.resolve({ data: approvalRows(db, filters).slice(0, 1) }),
            };
            return chain;
          },
          insert: (payload: Record<string, unknown>) => ({
            select: () => ({
              single: () => {
                db.insertedApprovals.push(payload);
                return Promise.resolve({
                  data: { id: `approval-${db.insertedApprovals.length}` },
                  error: null,
                });
              },
            }),
          }),
        };
      }

      throw new Error(`unexpected table ${table}`);
    },
  } as unknown as Parameters<typeof radarOportunidadeRunner>[0];
}

function approvalRows(db: FakeDb, filters: Record<string, unknown>) {
  return (db.approvals ?? []).filter((row) => (
    (!filters.doctor_id || row.doctor_id === filters.doctor_id)
    && (!filters.patient_id || row.patient_id === filters.patient_id)
    && (!filters.template_kind || row.template_kind === filters.template_kind)
    && (!filters.status || row.status === filters.status)
  ));
}

describe('growth automation runners', () => {
  it('radarOportunidadeRunner cria relatorio com oportunidades priorizadas', async () => {
    const db: FakeDb = {
      insertedApprovals: [],
      patients: [
        { id: 'pat-renewal', profile_id: 'prof-1', subscription_tier: 'pro', nutrition_goal: 'Hipertrofia', target_date: null, current_weight_kg: 72, target_weight_kg: 76, profiles: { name: 'Ana' } },
        { id: 'pat-upgrade', profile_id: 'prof-2', subscription_tier: 'free', nutrition_goal: 'Emagrecimento', target_date: null, current_weight_kg: 84, target_weight_kg: 78, profiles: { name: 'Bruno' } },
        { id: 'pat-return', profile_id: 'prof-3', subscription_tier: 'starter', nutrition_goal: 'Saude', target_date: null, current_weight_kg: 68, target_weight_kg: 66, profiles: { name: 'Carla' } },
        { id: 'pat-package', profile_id: 'prof-4', subscription_tier: 'pro', nutrition_goal: 'Performance', target_date: null, current_weight_kg: 80, target_weight_kg: 82, profiles: { name: 'Diego' } },
      ],
      plans: [
        { id: 'plan-1', patient_id: 'pat-renewal', title: 'Plano base', valid_until: dateDaysAhead(5) },
      ],
      checkins: [
        ...Array.from({ length: 6 }, (_, index) => ({ patient_id: 'pat-upgrade', date: dateDaysAgo(index + 1), followed_plan: true, trained: true })),
        { patient_id: 'pat-return', date: dateDaysAgo(20), followed_plan: true, trained: false },
        ...Array.from({ length: 4 }, (_, index) => ({ patient_id: 'pat-package', date: dateDaysAgo(index + 1), followed_plan: true, trained: true })),
      ],
      appointments: [
        { id: 'appt-1', patient_id: 'pat-package', status: 'confirmed', created_at: daysAgo(10) },
        { id: 'appt-2', patient_id: 'pat-package', status: 'confirmed', created_at: daysAgo(40) },
      ],
    };

    const out = await radarOportunidadeRunner(makeFakeSb(db), 'doc-1', { agentRunId: 'run-1' });

    expect(out.stats?.opportunities).toBeGreaterThanOrEqual(4);
    expect(out.stats?.draftsCreated).toBe(1);
    expect(out.markdown).toContain('Radar de Oportunidade');
    expect(db.insertedApprovals).toHaveLength(1);
    expect(db.insertedApprovals[0]).toMatchObject({
      agent_run_id: 'run-1',
      doctor_id: 'doc-1',
      template_kind: 'radar_oportunidade',
      kind: 'report',
    });
  });

  it('radarOportunidadeRunner evita duplicar relatorio pendente', async () => {
    const db: FakeDb = {
      insertedApprovals: [],
      approvals: [
        { id: 'approval-open', doctor_id: 'doc-1', template_kind: 'radar_oportunidade', status: 'pending' },
      ],
      patients: [
        { id: 'pat-1', profile_id: 'prof-1', subscription_tier: 'free', nutrition_goal: null, target_date: null, current_weight_kg: null, target_weight_kg: null, profiles: { name: 'Ana' } },
      ],
      checkins: Array.from({ length: 6 }, (_, index) => ({ patient_id: 'pat-1', date: dateDaysAgo(index + 1), followed_plan: true, trained: true })),
      plans: [],
      appointments: [],
    };

    const out = await radarOportunidadeRunner(makeFakeSb(db), 'doc-1', { agentRunId: 'run-2' });

    expect(out.stats?.draftsCreated).toBe(0);
    expect(out.stats?.skippedDuplicates).toBe(1);
    expect(db.insertedApprovals).toHaveLength(0);
  });

  it('campanhasInteligentesRunner segmenta carteira e cria rascunho supervisionado', async () => {
    const db: FakeDb = {
      insertedApprovals: [],
      patients: [
        { id: 'pat-active', profile_id: 'prof-1', nutrition_goal: 'Hipertrofia', subscription_tier: 'starter', profiles: { name: 'Ana' } },
        { id: 'pat-warm', profile_id: 'prof-2', nutrition_goal: 'Saude', subscription_tier: 'pro', profiles: { name: 'Bia' } },
        { id: 'pat-inactive', profile_id: 'prof-3', nutrition_goal: 'Emagrecimento', subscription_tier: 'pro', profiles: { name: 'Caio' } },
        { id: 'pat-due', profile_id: 'prof-4', nutrition_goal: 'Performance', subscription_tier: 'master', profiles: { name: 'Duda' } },
      ],
      checkins: [
        ...Array.from({ length: 5 }, (_, index) => ({ patient_id: 'pat-active', date: dateDaysAgo(index + 1), followed_plan: true })),
        { patient_id: 'pat-warm', date: dateDaysAgo(3), followed_plan: false },
      ],
      plans: [
        { patient_id: 'pat-due', valid_until: dateDaysAhead(3) },
      ],
      posts: [],
    };

    const out = await campanhasInteligentesRunner(makeFakeSb(db), 'doc-1', { agentRunId: 'run-3' });

    expect(out.stats?.campaigns).toBeGreaterThanOrEqual(4);
    expect(out.stats?.draftsCreated).toBe(1);
    expect(out.markdown).toContain('Campanhas Inteligentes');
    expect(db.insertedApprovals[0]).toMatchObject({
      agent_run_id: 'run-3',
      template_kind: 'campanhas_inteligentes',
      kind: 'report',
    });
  });

  it('campanhasInteligentesRunner fica silencioso sem pacientes', async () => {
    const db: FakeDb = { insertedApprovals: [], patients: [], plans: [], posts: [], checkins: [] };

    const out = await campanhasInteligentesRunner(makeFakeSb(db), 'doc-1', { agentRunId: 'run-4' });

    expect(out.stats?.totalPatients).toBe(0);
    expect(out.stats?.campaigns).toBe(0);
    expect(db.insertedApprovals).toHaveLength(0);
  });

  it('copilotoAprovacoesRunner agrupa fila pendente e destaca riscos', async () => {
    const longDraft = 'linha '.repeat(190);
    const db: FakeDb = {
      insertedApprovals: [],
      approvals: [
        {
          id: 'approval-charge',
          doctor_id: 'doc-1',
          patient_id: 'pat-1',
          template_kind: 'cobranca_educada',
          status: 'pending',
          kind: 'whatsapp_message',
          draft_text: longDraft,
          created_at: daysAgo(2),
          expires_at: daysAhead(1),
        },
        {
          id: 'approval-plan',
          doctor_id: 'doc-1',
          patient_id: 'pat-2',
          template_kind: 'rascunho_plano',
          status: 'pending',
          kind: 'plan_draft',
          draft_text: 'Plano novo',
          created_at: daysAgo(0.2),
          expires_at: daysAhead(3),
        },
      ],
    };

    const out = await copilotoAprovacoesRunner(makeFakeSb(db), 'doc-1', { agentRunId: 'run-5' });

    expect(out.stats?.pendingApprovals).toBe(2);
    expect(out.stats?.groups).toBe(2);
    expect(out.stats?.financialRisk).toBe(1);
    expect(out.stats?.clinicalRisk).toBe(1);
    expect(out.stats?.draftsCreated).toBe(1);
    expect(db.insertedApprovals[0]).toMatchObject({
      agent_run_id: 'run-5',
      template_kind: 'copiloto_aprovacoes',
      kind: 'report',
    });
  });

  it('copilotoAprovacoesRunner nao gera relatorio quando a fila util esta limpa', async () => {
    const db: FakeDb = {
      insertedApprovals: [],
      approvals: [
        {
          id: 'approval-self',
          doctor_id: 'doc-1',
          template_kind: 'copiloto_aprovacoes',
          status: 'pending',
          kind: 'report',
          draft_text: 'Relatorio ja pendente',
          created_at: daysAgo(0.1),
          expires_at: daysAhead(6),
        },
      ],
    };

    const out = await copilotoAprovacoesRunner(makeFakeSb(db), 'doc-1', { agentRunId: 'run-6' });

    expect(out.stats?.pendingApprovals).toBe(0);
    expect(out.stats?.draftsCreated).toBe(0);
    expect(db.insertedApprovals).toHaveLength(0);
  });
});
