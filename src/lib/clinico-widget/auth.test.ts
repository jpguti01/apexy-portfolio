import { describe, it, expect } from 'vitest';
import { validateBearer, resolveAgent } from './auth';

describe('validateBearer', () => {
  const SECRET = 'super-secret';

  it('aceita Bearer correto', () => {
    expect(validateBearer(`Bearer ${SECRET}`, SECRET)).toBe(true);
  });

  it('rejeita Bearer errado', () => {
    expect(validateBearer('Bearer wrong', SECRET)).toBe(false);
  });

  it('rejeita header null', () => {
    expect(validateBearer(null, SECRET)).toBe(false);
  });

  it('rejeita formato sem Bearer', () => {
    expect(validateBearer(SECRET, SECRET)).toBe(false);
  });

  it('rejeita secret vazio', () => {
    expect(validateBearer('Bearer ', '')).toBe(false);
  });
});

describe('resolveAgent', () => {
  function mockSupabase(opts: {
    user?: { id: string; email?: string } | null;
    profile?: { id: string; role: string } | null;
    doctor?: { id: string } | null;
  }) {
    return {
      auth: {
        admin: {
          listUsers: async () => ({
            data: {
              users: opts.user
                ? [{ id: opts.user.id, email: opts.user.email ?? 'x@y.com' }]
                : [],
            },
            error: null,
          }),
        },
      },
      from: (table: string) => {
        const data = table === 'profiles' ? opts.profile : opts.doctor;
        return {
          select: () => ({
            eq: () => ({ maybeSingle: async () => ({ data, error: null }) }),
          }),
        };
      },
    } as never;
  }

  it('admin sem doctor row', async () => {
    const res = await resolveAgent('admin@apex.app', mockSupabase({
      user: { id: 'u-1', email: 'admin@apex.app' },
      profile: { id: 'prof-1', role: 'admin' },
      doctor: null,
    }));
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.role).toBe('admin');
      expect(res.doctorId).toBeNull();
    }
  });

  it('doctor com doctor row', async () => {
    const res = await resolveAgent('doc@apex.app', mockSupabase({
      user: { id: 'u-2', email: 'doc@apex.app' },
      profile: { id: 'prof-2', role: 'doctor' },
      doctor: { id: 'doc-1' },
    }));
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.role).toBe('doctor');
      expect(res.doctorId).toBe('doc-1');
    }
  });

  it('email não cadastrado em auth.users', async () => {
    const res = await resolveAgent('zzz@x.com', mockSupabase({ user: null }));
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.reason).toBe('agent_unauthorized');
  });

  it('user existe mas sem profile', async () => {
    const res = await resolveAgent('x@y.com', mockSupabase({
      user: { id: 'u-1' },
      profile: null,
    }));
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.reason).toBe('agent_unauthorized');
  });

  it('role não é doctor nem admin', async () => {
    const res = await resolveAgent('p@apex.app', mockSupabase({
      user: { id: 'u-3', email: 'p@apex.app' },
      profile: { id: 'prof-3', role: 'patient' },
      doctor: null,
    }));
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.reason).toBe('role_unauthorized');
  });
});
