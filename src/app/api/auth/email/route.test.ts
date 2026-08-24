import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock `after` from next/server — em vitest não há request scope, então
// substituímos por um runner síncrono que executa a callback imediatamente.
vi.mock('next/server', async (importActual) => {
  const actual = await importActual<typeof import('next/server')>();
  return {
    ...actual,
    after: (cb: () => void | Promise<void>) => {
      try { void cb(); } catch { /* swallow */ }
    },
  };
});

vi.mock('@/lib/email/hook-verify', () => ({
  verifySupabaseAuthHook: vi.fn(),
}));
vi.mock('@/lib/email/auth-dispatcher', () => ({
  renderAuthEmail: vi.fn().mockResolvedValue({
    subject: 'S',
    html: '<p>h</p>',
    text: 't',
  }),
}));
vi.mock('@/lib/email/senders', () => ({
  getResend: () => ({
    emails: {
      send: vi.fn().mockResolvedValue({ data: { id: 're_1' }, error: null }),
    },
  }),
  fromAddressFor: () => 'Apexy Segurança <a@b.app>',
}));
vi.mock('@/lib/supabase/server', () => ({
  createAdminClient: () => ({
    from: () => ({ insert: vi.fn().mockResolvedValue({ error: null }) }),
  }),
}));

import { resolveAuthRedirectPath } from '@/lib/auth/redirect-path';
import { POST } from './route';
import { verifySupabaseAuthHook } from '@/lib/email/hook-verify';
import { renderAuthEmail } from '@/lib/email/auth-dispatcher';

beforeEach(() => {
  vi.stubEnv('APEX_BASE_URL', 'https://apexy.app');
  vi.stubEnv('APEX_LEGAL_NAME', 'X');
  vi.stubEnv('APEX_LEGAL_CNPJ', '0');
  vi.stubEnv('APEX_LEGAL_ADDRESS', '0');
  vi.stubEnv('APEX_FROM_SECURITY', 'a');
  vi.stubEnv('APEX_FROM_PRODUCT', 'b');
  vi.stubEnv('APEX_FROM_MARKETING', 'c');
  vi.mocked(verifySupabaseAuthHook).mockReset();
  vi.mocked(renderAuthEmail).mockClear();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('resolveAuthRedirectPath', () => {
  it('converte redirect absoluto em path interno', () => {
    expect(resolveAuthRedirectPath('https://apexy.app/welcome?x=1', 'https://apexy.app')).toBe(
      '/welcome?x=1',
    );
  });

  it('desembrulha callback /auth/confirm aninhado', () => {
    expect(
      resolveAuthRedirectPath(
        'https://apexy.app/auth/confirm?next=%2Fsignup-pro',
        'https://apexy.app',
      ),
    ).toBe('/signup-pro');
  });

  it('mantem a ponte de conclusao e seu identificador', () => {
    expect(
      resolveAuthRedirectPath(
        'https://apexy.app/auth/confirmed?next=%2Fsignup-pro&flow=flow-12345678',
        'https://apexy.app',
      ),
    ).toBe('/auth/confirmed?next=%2Fsignup-pro&flow=flow-12345678');
  });
});

describe('POST /api/auth/email', () => {
  it('rejeita 401 quando HMAC falha', async () => {
    vi.mocked(verifySupabaseAuthHook).mockImplementation(() => {
      throw new Error('bad signature');
    });
    const req = new Request('http://localhost/api/auth/email', {
      method: 'POST',
      headers: {
        'webhook-id': 'a',
        'webhook-timestamp': '0',
        'webhook-signature': 'v1,bad',
        'content-type': 'application/json',
      },
      body: '{}',
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it('roteia signup com 200 quando assinatura válida', async () => {
    vi.mocked(verifySupabaseAuthHook).mockReturnValue({
      user: { id: 'u1', email: 'x@y.com', user_metadata: { name: 'João' } },
      email_data: {
        token_hash: 'tk',
        redirect_to: 'https://apexy.app/welcome',
        email_action_type: 'signup',
        site_url: 'https://apexy.app',
      },
    });
    const req = new Request('http://localhost/api/auth/email', {
      method: 'POST',
      headers: {
        'webhook-id': 'a',
        'webhook-timestamp': '0',
        'webhook-signature': 'sig',
        'content-type': 'application/json',
      },
      body: '{}',
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const actionUrl = new URL(vi.mocked(renderAuthEmail).mock.calls[0][0].actionUrl);
    expect(actionUrl.origin).toBe('https://apexy.app');
    expect(actionUrl.pathname).toBe('/auth/confirm');
    expect(actionUrl.searchParams.get('next')).toBe('/welcome');
  });

  it('ignora site_url apontando para a API do Supabase', async () => {
    vi.mocked(verifySupabaseAuthHook).mockReturnValue({
      user: { id: 'u1', email: 'x@y.com', user_metadata: { name: 'Joao' } },
      email_data: {
        token_hash: 'tk',
        redirect_to: 'http://localhost:3000/auth/confirm?next=%2F',
        email_action_type: 'signup',
        site_url: 'https://example.supabase.co/auth/v1',
      },
    });
    const req = new Request('http://localhost/api/auth/email', {
      method: 'POST',
      headers: {
        'webhook-id': 'a',
        'webhook-timestamp': '0',
        'webhook-signature': 'sig',
        'content-type': 'application/json',
      },
      body: '{}',
    });

    const res = await POST(req);

    expect(res.status).toBe(200);
    const actionUrl = new URL(vi.mocked(renderAuthEmail).mock.calls[0][0].actionUrl);
    expect(actionUrl.origin).toBe('https://apexy.app');
    expect(actionUrl.pathname).toBe('/auth/confirm');
    expect(actionUrl.searchParams.get('token_hash')).toBe('tk');
    expect(actionUrl.searchParams.get('type')).toBe('signup');
    expect(actionUrl.searchParams.get('next')).toBe('/');
  });

  it('usa redirect_to como fallback quando a base do app nao esta no env', async () => {
    vi.stubEnv('APEX_BASE_URL', '');
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '');
    vi.stubEnv('NEXT_PUBLIC_APP_URL', '');
    vi.mocked(verifySupabaseAuthHook).mockReturnValue({
      user: { id: 'u1', email: 'x@y.com', user_metadata: { name: 'Joao' } },
      email_data: {
        token_hash: 'tk',
        redirect_to: 'http://localhost:3000/',
        email_action_type: 'signup',
        site_url: 'https://example.supabase.co/auth/v1',
      },
    });
    const req = new Request('http://localhost/api/auth/email', {
      method: 'POST',
      headers: {
        'webhook-id': 'a',
        'webhook-timestamp': '0',
        'webhook-signature': 'sig',
        'content-type': 'application/json',
      },
      body: '{}',
    });

    const res = await POST(req);

    expect(res.status).toBe(200);
    const actionUrl = new URL(vi.mocked(renderAuthEmail).mock.calls[0][0].actionUrl);
    expect(actionUrl.origin).toBe('http://localhost:3000');
    expect(actionUrl.pathname).toBe('/auth/confirm');
    expect(actionUrl.searchParams.get('next')).toBe('/');
  });
});
