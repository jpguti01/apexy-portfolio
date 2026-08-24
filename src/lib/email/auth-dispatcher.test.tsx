import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderAuthEmail } from './auth-dispatcher';

beforeEach(() => {
  vi.stubEnv('APEX_BASE_URL', 'https://apexy.app');
  vi.stubEnv('APEX_LEGAL_NAME', 'Apexy Ltda');
  vi.stubEnv('APEX_LEGAL_CNPJ', '00.000.000/0001-00');
  vi.stubEnv('APEX_LEGAL_ADDRESS', 'Rua Y, 1');
  vi.stubEnv('APEX_FROM_SECURITY', 'Apexy Segurança <a@b.app>');
  vi.stubEnv('APEX_FROM_PRODUCT', 'b');
  vi.stubEnv('APEX_FROM_MARKETING', 'c');
});

describe('renderAuthEmail', () => {
  it('signup retorna subject + html + text', async () => {
    const result = await renderAuthEmail({
      type: 'signup',
      to: 'x@y.com',
      name: 'João',
      actionUrl: 'https://apexy.app/c?t=1',
    });
    expect(result.subject).toContain('Confirme');
    expect(result.html).toContain('João');
    expect(result.text).toBeTruthy();
  });

  it('email_change usa oldEmail e newEmail', async () => {
    const result = await renderAuthEmail({
      type: 'email_change',
      to: 'novo@y.com',
      oldEmail: 'antigo@y.com',
      newEmail: 'novo@y.com',
      actionUrl: 'https://apexy.app/c?t=1',
      isNewAddress: true,
    });
    expect(result.html).toContain('antigo@y.com');
    expect(result.html).toContain('novo@y.com');
    expect(result.subject).toContain('Confirme seu novo email');
  });

  it('email_change pra endereço ATUAL usa subject de notificação', async () => {
    const result = await renderAuthEmail({
      type: 'email_change',
      to: 'antigo@y.com',
      oldEmail: 'antigo@y.com',
      newEmail: 'novo@y.com',
      actionUrl: 'https://apexy.app/c?t=1',
      isNewAddress: false,
    });
    expect(result.subject).toContain('Notificação de troca');
    expect(result.html).toContain('Não foi você');
  });

  it('throws em type desconhecido', async () => {
    await expect(
      renderAuthEmail({ type: 'unknown' as never, to: 'x', actionUrl: 'y' }),
    ).rejects.toThrow();
  });
});
