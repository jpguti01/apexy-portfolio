import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock evolution + abacatepay BEFORE import of send-on-approve
vi.mock('@/lib/whatsapp/evolution', () => ({
  sendText: vi.fn(async () => ({ key: { id: 'msg_xyz_001', remoteJid: '5511999999999', fromMe: true } })),
  sendMedia: vi.fn(async () => ({ key: { id: 'media_xyz_001', remoteJid: '5511999999999', fromMe: true } })),
}));
vi.mock('@/lib/abacatepay/client', () => ({
  createPixCharge: vi.fn(async () => ({
    id: 'charge_abc_001',
    status: 'PENDING',
    amount: 15000,
    brCode: 'BR001',
    brCodeBase64: 'B64',
    url: 'https://abacatepay.com/charge/abc',
    expiresAt: new Date(Date.now() + 86400000).toISOString(),
  })),
}));
vi.mock('../plan-pdf', () => ({
  renderPlanPdf: vi.fn(async () => new Uint8Array([37, 80, 68, 70])),
}));

import { sendApproval } from '../send-on-approve';

type FakeSb = {
  approvals: Record<string, Record<string, unknown>>;
  patients: Record<string, Record<string, unknown>>;
  profiles: Record<string, Record<string, unknown>>;
  doctors?: Record<string, Record<string, unknown>>;
  payments: Record<string, unknown>[];
};

function makeFakeSb(initial: FakeSb): unknown {
  return {
    from: (table: string) => ({
      select: (_c: string) => ({
        eq: (col: string, val: unknown) => ({
          maybeSingle: async () => {
            if (table === 'agent_approvals') return { data: initial.approvals[val as string] ?? null };
            if (table === 'patients') return { data: initial.patients[val as string] ?? null };
            if (table === 'profiles') return { data: initial.profiles[val as string] ?? null };
            if (table === 'doctors') return { data: initial.doctors?.[val as string] ?? null };
            return { data: null };
          },
          eq: (_c2: string, _v2: unknown) => ({
            order: (_o: string, _d: { ascending: boolean }) => ({
              limit: async () => ({ data: initial.payments }),
            }),
          }),
        }),
      }),
      update: (patch: Record<string, unknown>) => ({
        eq: async (_col: string, val: unknown) => {
          if (table === 'agent_approvals' && initial.approvals[val as string]) {
            Object.assign(initial.approvals[val as string], patch);
          }
          return { error: null };
        },
      }),
    }),
    storage: {
      from: () => ({
        upload: async () => ({ error: null }),
        createSignedUrl: async () => ({ data: { signedUrl: 'https://storage.local/a1.pdf' }, error: null }),
      }),
    },
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('sendApproval', () => {
  it('renders and sends plan_draft as media', async () => {
    const sb = makeFakeSb({
      approvals: {
        'a1': {
          id: 'a1', doctor_id: 'd1', patient_id: 'p1',
          template_kind: 'rascunho_plano', kind: 'plan_draft',
          draft_text: '## Plan', edited_text: null,
          draft_json: { meals: [] },
          status: 'approved',
        },
      },
      patients: { p1: { id: 'p1', profile_id: 'prof1' } },
      profiles: {
        prof1: { id: 'prof1', name: 'Paciente Teste', phone: '5511999999999', email: null, cpf: null },
        docProf: { id: 'docProf', name: 'Dra Teste', phone: null, email: null, cpf: null },
      },
      doctors: { d1: { id: 'd1', profile_id: 'docProf' } },
      payments: [],
    });
    const result = await sendApproval(sb as never, 'a1');
    expect(result.ok).toBe(true);
  });

  it('returns failed if approval not in approved state', async () => {
    const sb = makeFakeSb({
      approvals: {
        'a2': {
          id: 'a2', doctor_id: 'd1', patient_id: 'p1',
          template_kind: 'cobranca_educada', kind: 'whatsapp_message',
          draft_text: 'olá', edited_text: null,
          status: 'pending',
        },
      },
      patients: {}, profiles: {}, payments: [],
    });
    const result = await sendApproval(sb as never, 'a2');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain('cannot send from status');
  });

  it('idempotent — does not re-send if already sent', async () => {
    const sb = makeFakeSb({
      approvals: {
        'a3': {
          id: 'a3', doctor_id: 'd1', patient_id: 'p1',
          template_kind: 'cobranca_educada', kind: 'whatsapp_message',
          draft_text: 'olá', edited_text: null,
          status: 'sent',
        },
      },
      patients: {}, profiles: {}, payments: [],
    });
    const result = await sendApproval(sb as never, 'a3');
    expect(result.ok).toBe(true);
  });

  it('marks failed when patient has no phone', async () => {
    const sb = makeFakeSb({
      approvals: {
        'a4': {
          id: 'a4', doctor_id: 'd1', patient_id: 'p1',
          template_kind: 'reengajamento', kind: 'whatsapp_message',
          draft_text: 'oi', edited_text: null,
          status: 'approved',
        },
      },
      patients: { 'p1': { id: 'p1', profile_id: 'pf1' } },
      profiles: { 'pf1': { id: 'pf1', name: 'João', phone: null, email: 'j@a.com', cpf: '11122233344' } },
      payments: [],
    });
    const result = await sendApproval(sb as never, 'a4');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe('patient_no_phone');
  });
});
