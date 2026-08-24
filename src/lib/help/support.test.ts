import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { buildWhatsAppUrl } from './support';

describe('buildWhatsAppUrl', () => {
  const ORIGINAL_ENV = process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP;

  beforeEach(() => {
    delete process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP;
  });

  afterEach(() => {
    if (ORIGINAL_ENV) process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP = ORIGINAL_ENV;
  });

  it('uses fallback phone when env var is unset', () => {
    const url = buildWhatsAppUrl();
    expect(url).toContain('https://wa.me/5500000000000');
  });

  it('strips non-digit characters from env var phone', () => {
    process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP = '+55 (00) 00000-0000';
    const url = buildWhatsAppUrl();
    expect(url).toContain('https://wa.me/5500000000000');
  });

  it('uses fallback message when name is missing', () => {
    const url = buildWhatsAppUrl();
    expect(url).toContain(`text=${encodeURIComponent('Oi, vim da Apex')}`);
  });

  it('uses first name when name is provided', () => {
    const url = buildWhatsAppUrl('João Pedro Silva');
    expect(url).toContain(`text=${encodeURIComponent('Oi, sou João pela Apex')}`);
  });

  it('trims whitespace from name', () => {
    const url = buildWhatsAppUrl('  Maria  ');
    expect(url).toContain(`text=${encodeURIComponent('Oi, sou Maria pela Apex')}`);
  });

  it('falls back when name is only whitespace', () => {
    const url = buildWhatsAppUrl('   ');
    expect(url).toContain(`text=${encodeURIComponent('Oi, vim da Apex')}`);
  });
});
