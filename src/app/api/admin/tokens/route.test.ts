// src/app/api/admin/tokens/route.test.ts
//
// Cobertura para POST /api/admin/tokens (admin grant/revoke).
// Mock do client Supabase no boundary, capturando o insert em
// token_transactions e o update em patients para validar payloads.

import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}));

import { NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { POST } from './route';

const USER = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const ADMIN_PROFILE = '11111111-1111-4111-8111-111111111111';
const PATIENT = '22222222-2222-4222-8222-222222222222';

interface InsertedTx {
  patient_id: string;
  delta: number;
  reason: string;
  source_kind: string;
  source_id: string;
  meta_json: { note: string };
}

interface BalanceUpdate {
  tokens_balance: number;
}

interface StubOptions {
  user: { id: string } | null;
  profile: { id: string; role: string } | null;
  patient: { tokens_balance: number | null } | null;
  txInsertError?: { message: string } | null;
  balanceUpdateError?: { message: string } | null;
}

function makeSb(opts: StubOptions, captures: {
  txInserts: InsertedTx[];
  balanceUpdates: BalanceUpdate[];
}) {
  return {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: opts.user }, error: null }),
    },
    from: vi.fn().mockImplementation((table: string) => {
      if (table === 'profiles') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: vi.fn().mockResolvedValue({ data: opts.profile, error: null }),
            }),
          }),
        };
      }
      if (table === 'patients') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: vi.fn().mockResolvedValue({ data: opts.patient, error: null }),
            }),
          }),
          update: vi.fn((u: BalanceUpdate) => {
            captures.balanceUpdates.push(u);
            return {
              eq: vi.fn().mockResolvedValue({ error: opts.balanceUpdateError ?? null }),
            };
          }),
        };
      }
      if (table === 'token_transactions') {
        return {
          insert: vi.fn((row: InsertedTx) => {
            captures.txInserts.push(row);
            return Promise.resolve({ error: opts.txInsertError ?? null });
          }),
        };
      }
      throw new Error(`unexpected sb.from('${table}') in test`);
    }),
  };
}

function jsonReq(body: unknown): NextRequest {
  return new NextRequest('http://localhost/api/admin/tokens', {
    method: 'POST',
    body: body === undefined ? undefined : JSON.stringify(body),
    headers: { 'content-type': 'application/json' },
  });
}

beforeEach(() => {
  vi.mocked(createClient).mockReset();
});

describe('POST /api/admin/tokens', () => {
  it('anon → 401', async () => {
    const captures = { txInserts: [] as InsertedTx[], balanceUpdates: [] as BalanceUpdate[] };
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb(
        { user: null, profile: null, patient: null },
        captures
      )
    );
    const res = await POST(jsonReq({ patient_id: PATIENT, delta: 10, reason_note: 'compensation' }));
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: 'unauthorized' });
    expect(captures.txInserts).toHaveLength(0);
  });

  it('non-admin role → 403', async () => {
    const captures = { txInserts: [] as InsertedTx[], balanceUpdates: [] as BalanceUpdate[] };
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb(
        {
          user: { id: USER },
          profile: { id: ADMIN_PROFILE, role: 'patient' },
          patient: null,
        },
        captures
      )
    );
    const res = await POST(jsonReq({ patient_id: PATIENT, delta: 10, reason_note: 'compensation' }));
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: 'forbidden' });
    expect(captures.txInserts).toHaveLength(0);
  });

  it('missing profile row → 403', async () => {
    const captures = { txInserts: [] as InsertedTx[], balanceUpdates: [] as BalanceUpdate[] };
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb(
        { user: { id: USER }, profile: null, patient: null },
        captures
      )
    );
    const res = await POST(jsonReq({ patient_id: PATIENT, delta: 10, reason_note: 'compensation' }));
    expect(res.status).toBe(403);
  });

  it('invalid body — missing fields → 400', async () => {
    const captures = { txInserts: [] as InsertedTx[], balanceUpdates: [] as BalanceUpdate[] };
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb(
        {
          user: { id: USER },
          profile: { id: ADMIN_PROFILE, role: 'admin' },
          patient: { tokens_balance: 0 },
        },
        captures
      )
    );
    const res = await POST(jsonReq({}));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'invalid_input' });
    expect(captures.txInserts).toHaveLength(0);
  });

  it('delta=0 → 400 (Zod rejects)', async () => {
    const captures = { txInserts: [] as InsertedTx[], balanceUpdates: [] as BalanceUpdate[] };
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb(
        {
          user: { id: USER },
          profile: { id: ADMIN_PROFILE, role: 'admin' },
          patient: { tokens_balance: 5 },
        },
        captures
      )
    );
    const res = await POST(
      jsonReq({ patient_id: PATIENT, delta: 0, reason_note: 'no-op attempt' })
    );
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'invalid_input' });
    expect(captures.txInserts).toHaveLength(0);
  });

  it('reason_note too short → 400', async () => {
    const captures = { txInserts: [] as InsertedTx[], balanceUpdates: [] as BalanceUpdate[] };
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb(
        {
          user: { id: USER },
          profile: { id: ADMIN_PROFILE, role: 'admin' },
          patient: { tokens_balance: 5 },
        },
        captures
      )
    );
    const res = await POST(
      jsonReq({ patient_id: PATIENT, delta: 10, reason_note: 'oi' })
    );
    expect(res.status).toBe(400);
  });

  it('non-uuid patient_id → 400', async () => {
    const captures = { txInserts: [] as InsertedTx[], balanceUpdates: [] as BalanceUpdate[] };
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb(
        {
          user: { id: USER },
          profile: { id: ADMIN_PROFILE, role: 'admin' },
          patient: { tokens_balance: 5 },
        },
        captures
      )
    );
    const res = await POST(
      jsonReq({ patient_id: 'not-a-uuid', delta: 10, reason_note: 'compensation' })
    );
    expect(res.status).toBe(400);
  });

  it('valid grant → 200, balance increases, tx logged with admin_grant', async () => {
    const captures = { txInserts: [] as InsertedTx[], balanceUpdates: [] as BalanceUpdate[] };
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb(
        {
          user: { id: USER },
          profile: { id: ADMIN_PROFILE, role: 'admin' },
          patient: { tokens_balance: 5 },
        },
        captures
      )
    );
    const res = await POST(
      jsonReq({ patient_id: PATIENT, delta: 10, reason_note: 'manual compensation for outage' })
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, balance_after: 15 });
    expect(captures.txInserts).toHaveLength(1);
    expect(captures.txInserts[0]).toEqual({
      patient_id: PATIENT,
      delta: 10,
      reason: 'admin_grant',
      source_kind: 'admin',
      source_id: ADMIN_PROFILE,
      meta_json: { note: 'manual compensation for outage' },
    });
    expect(captures.balanceUpdates).toEqual([{ tokens_balance: 15 }]);
  });

  it('valid revoke → 200, balance decreases, tx logged with admin_revoke', async () => {
    const captures = { txInserts: [] as InsertedTx[], balanceUpdates: [] as BalanceUpdate[] };
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb(
        {
          user: { id: USER },
          profile: { id: ADMIN_PROFILE, role: 'admin' },
          patient: { tokens_balance: 20 },
        },
        captures
      )
    );
    const res = await POST(
      jsonReq({ patient_id: PATIENT, delta: -7, reason_note: 'fraud detected — partial clawback' })
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, balance_after: 13 });
    expect(captures.txInserts[0]?.reason).toBe('admin_revoke');
    expect(captures.txInserts[0]?.delta).toBe(-7);
    expect(captures.balanceUpdates).toEqual([{ tokens_balance: 13 }]);
  });

  it('patient not found → 404', async () => {
    const captures = { txInserts: [] as InsertedTx[], balanceUpdates: [] as BalanceUpdate[] };
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb(
        {
          user: { id: USER },
          profile: { id: ADMIN_PROFILE, role: 'admin' },
          patient: null,
        },
        captures
      )
    );
    const res = await POST(
      jsonReq({ patient_id: PATIENT, delta: 10, reason_note: 'compensation note' })
    );
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: 'patient_not_found' });
    expect(captures.txInserts).toHaveLength(0);
  });

  it('null tokens_balance is treated as 0', async () => {
    const captures = { txInserts: [] as InsertedTx[], balanceUpdates: [] as BalanceUpdate[] };
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb(
        {
          user: { id: USER },
          profile: { id: ADMIN_PROFILE, role: 'admin' },
          patient: { tokens_balance: null },
        },
        captures
      )
    );
    const res = await POST(
      jsonReq({ patient_id: PATIENT, delta: 5, reason_note: 'initial seed' })
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, balance_after: 5 });
  });
});
