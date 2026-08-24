import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}));

import { resolveConfirmRedirectPath } from '@/lib/auth/redirect-path';

describe('resolveConfirmRedirectPath', () => {
  it('aceita path relativo', () => {
    expect(resolveConfirmRedirectPath('/signup-pro', 'https://apexy.app')).toBe('/signup-pro');
  });

  it('converte URL absoluta em path interno', () => {
    expect(resolveConfirmRedirectPath('https://apexy.app', 'https://apexy.app')).toBe('/');
    expect(resolveConfirmRedirectPath('https://apexy.app/welcome?x=1', 'https://apexy.app')).toBe(
      '/welcome?x=1',
    );
  });

  it('desembrulha /auth/confirm aninhado', () => {
    expect(
      resolveConfirmRedirectPath(
        'https://apexy.app/auth/confirm?next=%2Fredefinir-senha',
        'https://apexy.app',
      ),
    ).toBe('/redefinir-senha');
  });

  it('preserva a ponte de confirmação entre abas', () => {
    expect(
      resolveConfirmRedirectPath(
        '/auth/confirmed?next=%2Fsignup-pro&flow=flow-12345678',
        'https://apexy.app',
      ),
    ).toBe('/auth/confirmed?next=%2Fsignup-pro&flow=flow-12345678');
  });
});
