import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST } from './route';

vi.mock('@/lib/auth/require', () => ({
  requireRoleApi: vi.fn(),
}));

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}));

import { requireRoleApi } from '@/lib/auth/require';
import { createClient } from '@/lib/supabase/server';

describe('POST /api/feature-waitlist', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('retorna 401 sem auth', async () => {
    (requireRoleApi as ReturnType<typeof vi.fn>).mockResolvedValue({ ok: false, status: 401 });
    const req = new Request('http://localhost/api/feature-waitlist', {
      method: 'POST',
      body: JSON.stringify({ feature_key: 'integrations' }),
    });
    const res = await POST(req as never);
    expect(res.status).toBe(401);
  });

  it('retorna 400 sem feature_key', async () => {
    (requireRoleApi as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      ctx: { profile: { id: 'p1' } },
    });
    const req = new Request('http://localhost/api/feature-waitlist', {
      method: 'POST',
      body: JSON.stringify({}),
    });
    const res = await POST(req as never);
    expect(res.status).toBe(400);
  });

  it('insere e retorna 200 com feature_key válido', async () => {
    (requireRoleApi as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      ctx: { profile: { id: 'p1' } },
    });
    const upsert = vi.fn().mockResolvedValue({ error: null });
    (createClient as ReturnType<typeof vi.fn>).mockResolvedValue({
      from: () => ({ upsert }),
    });
    const req = new Request('http://localhost/api/feature-waitlist', {
      method: 'POST',
      body: JSON.stringify({ feature_key: 'integrations' }),
    });
    const res = await POST(req as never);
    expect(res.status).toBe(200);
    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({ profile_id: 'p1', feature_key: 'integrations' }),
      expect.objectContaining({ onConflict: 'profile_id,feature_key' }),
    );
  });
});
