import { describe, it, expect, vi, afterEach } from 'vitest';
import { getEmailEnv, isLegalConfigPending } from './env';

describe('email env', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('returns 3 from-addresses + legal info', () => {
    vi.stubEnv('APEX_FROM_SECURITY', 'Sec <a@b.app>');
    vi.stubEnv('APEX_FROM_PRODUCT', 'Prod <c@b.app>');
    vi.stubEnv('APEX_FROM_MARKETING', 'Mkt <d@e.app>');
    vi.stubEnv('APEX_LEGAL_NAME', 'X Ltda');
    vi.stubEnv('APEX_LEGAL_CNPJ', '00.000.000/0001-00');
    vi.stubEnv('APEX_LEGAL_ADDRESS', 'Rua Y, 1');
    vi.stubEnv('APEX_BASE_URL', 'https://x.app');

    const env = getEmailEnv();
    expect(env.fromSecurity).toBe('Sec <a@b.app>');
    expect(env.fromProduct).toBe('Prod <c@b.app>');
    expect(env.fromMarketing).toBe('Mkt <d@e.app>');
    expect(env.legal.name).toBe('X Ltda');
    expect(env.legal.cnpj).toBe('00.000.000/0001-00');
    expect(env.baseUrl).toBe('https://x.app');
  });

  it('isLegalConfigPending true quando CNPJ ou endereço placeholder', () => {
    vi.stubEnv('APEX_LEGAL_CNPJ', '__CNPJ_PENDENTE__');
    vi.stubEnv('APEX_LEGAL_ADDRESS', 'Rua Y, 1');
    expect(isLegalConfigPending()).toBe(true);
  });

  it('throws se from-address obrigatório faltar', () => {
    vi.stubEnv('APEX_FROM_SECURITY', '');
    expect(() => getEmailEnv()).toThrow(/APEX_FROM_SECURITY/);
  });
});
