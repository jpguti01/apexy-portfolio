import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST } from './route';

vi.mock('@/lib/auth/require', () => ({ requireRoleApi: vi.fn() }));
vi.mock('@/lib/supabase/server', () => ({ createClient: vi.fn() }));
vi.mock('@/lib/security/password-policy', () => ({ checkPasswordPolicy: vi.fn() }));

import { requireRoleApi } from '@/lib/auth/require';
import { createClient } from '@/lib/supabase/server';
import { checkPasswordPolicy } from '@/lib/security/password-policy';

describe('POST /api/account/password', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    (checkPasswordPolicy as ReturnType<typeof vi.fn>).mockResolvedValue({ ok: true });
  });

  it('401 sem auth', async () => {
    (requireRoleApi as ReturnType<typeof vi.fn>).mockResolvedValue({ ok: false, status: 401 });
    const req = new Request('http://localhost/api/account/password', {
      method: 'POST',
      body: JSON.stringify({ current: 'a', next: 'b12345678' }),
    });
    const res = await POST(req as never);
    expect(res.status).toBe(401);
  });

  it('422 nova senha fora da política', async () => {
    (requireRoleApi as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      ctx: { profile: { id: 'p1' } },
    });
    (checkPasswordPolicy as ReturnType<typeof vi.fn>).mockResolvedValue({ ok: false, code: 'password_too_short' });
    const req = new Request('http://localhost/api/account/password', {
      method: 'POST',
      body: JSON.stringify({ current: 'aaaaaaaa', next: 'short' }),
    });
    const res = await POST(req as never);
    expect(res.status).toBe(422);
  });

  it('400 senha igual à atual', async () => {
    (requireRoleApi as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      ctx: { profile: { id: 'p1' } },
    });
    const req = new Request('http://localhost/api/account/password', {
      method: 'POST',
      body: JSON.stringify({ current: 'Mesma-Segura-123!', next: 'Mesma-Segura-123!' }),
    });
    const res = await POST(req as never);
    expect(res.status).toBe(400);
  });

  it('401 senha atual incorreta', async () => {
    (requireRoleApi as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      ctx: { profile: { id: 'p1' } },
    });
    (createClient as ReturnType<typeof vi.fn>).mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { email: 'm@x.com' } } }),
        signInWithPassword: vi.fn().mockResolvedValue({ error: { message: 'invalid' } }),
        updateUser: vi.fn(),
      },
      from: vi.fn(),
    });
    const req = new Request('http://localhost/api/account/password', {
      method: 'POST',
      body: JSON.stringify({ current: 'Errada-Segura-123!', next: 'Nova-Segura-456!' }),
    });
    const res = await POST(req as never);
    expect(res.status).toBe(401);
  });

  it('200 troca senha + audit', async () => {
    (requireRoleApi as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      ctx: { profile: { id: 'p1' } },
    });
    const insert = vi.fn().mockResolvedValue({ error: null });
    (createClient as ReturnType<typeof vi.fn>).mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { email: 'm@x.com' } } }),
        signInWithPassword: vi.fn().mockResolvedValue({ error: null }),
        updateUser: vi.fn().mockResolvedValue({ error: null }),
      },
      from: vi.fn().mockReturnValue({ insert }),
    });
    const req = new Request('http://localhost/api/account/password', {
      method: 'POST',
      body: JSON.stringify({ current: 'Velha-Segura-123!', next: 'Nova-Segura-456!' }),
    });
    const res = await POST(req as never);
    expect(res.status).toBe(200);
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({ scope: 'settings', tool_name: 'password_changed' }),
    );
  });
});
