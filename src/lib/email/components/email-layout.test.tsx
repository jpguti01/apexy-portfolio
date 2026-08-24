import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render } from '@react-email/render';
import React from 'react';
import { EmailLayout } from './email-layout';

describe('EmailLayout', () => {
  beforeEach(() => {
    vi.stubEnv('APEX_LEGAL_NAME', 'Apexy Ltda');
    vi.stubEnv('APEX_LEGAL_CNPJ', '00.000.000/0001-00');
    vi.stubEnv('APEX_LEGAL_ADDRESS', 'Rua Y, 1');
    vi.stubEnv('APEX_BASE_URL', 'https://apexy.app');
    vi.stubEnv('APEX_FROM_SECURITY', 'Apexy Segurança <seguranca@apexy.app>');
    vi.stubEnv('APEX_FROM_PRODUCT', 'Apex <apex@apexy.app>');
    vi.stubEnv('APEX_FROM_MARKETING', 'Apexy <novidades@send.apexy.app>');
  });

  it('renderiza preview text + body + footer auth com notice de no-reply', async () => {
    const html = await render(
      <EmailLayout previewText="Confirme acesso" category="auth">
        <p>conteúdo</p>
      </EmailLayout>,
    );
    expect(html).toContain('Confirme acesso');
    expect(html).toContain('Apexy Ltda');
    expect(html).toContain('não recebe respostas');
    expect(html).not.toContain('Descadastrar');
  });

  it('footer marketing tem unsubscribe link', async () => {
    const html = await render(
      <EmailLayout previewText="x" category="marketing" unsubscribeToken="abc">
        <p>conteúdo</p>
      </EmailLayout>,
    );
    expect(html).toContain('Descadastrar');
    expect(html).toContain('/unsubscribe?token=abc');
  });

  it('footer transactional sem unsubscribe nem aviso de no-reply', async () => {
    const html = await render(
      <EmailLayout previewText="x" category="transactional">
        <p>conteúdo</p>
      </EmailLayout>,
    );
    expect(html).not.toContain('Descadastrar');
    expect(html).not.toContain('não recebe respostas');
  });
});
