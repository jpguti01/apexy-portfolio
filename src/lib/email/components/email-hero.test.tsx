import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render } from '@react-email/render';
import React from 'react';
import { EmailHero } from './email-hero';

beforeEach(() => {
  vi.stubEnv('APEX_BASE_URL', 'https://apexy.app');
  vi.stubEnv('APEX_LEGAL_NAME', 'X');
  vi.stubEnv('APEX_LEGAL_CNPJ', 'Y');
  vi.stubEnv('APEX_LEGAL_ADDRESS', 'Z');
  vi.stubEnv('APEX_FROM_SECURITY', 'a');
  vi.stubEnv('APEX_FROM_PRODUCT', 'b');
  vi.stubEnv('APEX_FROM_MARKETING', 'c');
});

describe('EmailHero', () => {
  it('renderiza title em Inter + monogram opcional', async () => {
    const html = await render(
      <EmailHero monogram title="Bem-vindo à Apexy.">
        Conteúdo do hero
      </EmailHero>,
    );
    expect(html).toContain('Bem-vindo à Apexy.');
    expect(html).toContain('Inter');
  });

  it('renderiza eyebrow quando provido (data por extenso)', async () => {
    const html = await render(
      <EmailHero eyebrow="Sexta, 9 de maio" title="Sua semana">
        x
      </EmailHero>,
    );
    expect(html).toContain('Sexta, 9 de maio');
  });
});
