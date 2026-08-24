import { describe, expect, it, vi, beforeEach } from 'vitest';
import { POST } from './route';

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}));

import { createClient } from '@/lib/supabase/server';

describe('POST /api/locale', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 400 for invalid locale', async () => {
    (createClient as ReturnType<typeof vi.fn>).mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null } }) },
      from: vi.fn(),
    });
    const req = new Request('http://localhost/api/locale', {
      method: 'POST',
      body: JSON.stringify({ locale: 'it' }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it('returns 400 for missing body', async () => {
    (createClient as ReturnType<typeof vi.fn>).mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null } }) },
      from: vi.fn(),
    });
    const req = new Request('http://localhost/api/locale', {
      method: 'POST',
      body: 'not json',
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it('sets cookie and returns 200 for valid locale (anonymous)', async () => {
    (createClient as ReturnType<typeof vi.fn>).mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null } }) },
      from: vi.fn(),
    });
    const req = new Request('http://localhost/api/locale', {
      method: 'POST',
      body: JSON.stringify({ locale: 'en' }),
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const setCookie = res.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain('apex.locale=en');
    expect(setCookie).toContain('apex.locale.source=manual');
  });

  it('sets cookie and returns 200 for German locale (anonymous)', async () => {
    (createClient as ReturnType<typeof vi.fn>).mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null } }) },
      from: vi.fn(),
    });
    const req = new Request('http://localhost/api/locale', {
      method: 'POST',
      body: JSON.stringify({ locale: 'de' }),
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const setCookie = res.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain('apex.locale=de');
    expect(setCookie).toContain('apex.locale.source=manual');
  });

  it('updates profiles.locale when authenticated', async () => {
    const update = vi.fn().mockReturnValue({ eq: vi.fn().mockResolvedValue({ data: null, error: null }) });
    const from = vi.fn().mockReturnValue({ update });
    (createClient as ReturnType<typeof vi.fn>).mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'user-123' } } }),
      },
      from,
    });
    const req = new Request('http://localhost/api/locale', {
      method: 'POST',
      body: JSON.stringify({ locale: 'pt-BR' }),
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(from).toHaveBeenCalledWith('profiles');
    expect(update).toHaveBeenCalledWith({ locale: 'pt-BR' });
  });

  it('aceita measurement_system isolado e seta cookie apex.units (anonymous)', async () => {
    (createClient as ReturnType<typeof vi.fn>).mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null } }) },
      from: vi.fn(),
    });
    const req = new Request('http://localhost/api/locale', {
      method: 'POST',
      body: JSON.stringify({ measurement_system: 'imperial' }),
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const setCookie = res.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain('apex.units=imperial');
  });

  it('rejeita measurement_system inválido', async () => {
    (createClient as ReturnType<typeof vi.fn>).mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null } }) },
      from: vi.fn(),
    });
    const req = new Request('http://localhost/api/locale', {
      method: 'POST',
      body: JSON.stringify({ measurement_system: 'stones' }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it('rejeita body vazio (sem locale nem measurement_system)', async () => {
    (createClient as ReturnType<typeof vi.fn>).mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null } }) },
      from: vi.fn(),
    });
    const req = new Request('http://localhost/api/locale', {
      method: 'POST',
      body: JSON.stringify({}),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it('aceita country e deriva apex.units quando unidade nao foi enviada', async () => {
    (createClient as ReturnType<typeof vi.fn>).mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null } }) },
      from: vi.fn(),
    });
    const req = new Request('http://localhost/api/locale', {
      method: 'POST',
      body: JSON.stringify({ country: 'us' }),
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const setCookie = res.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain('apex.country=US');
    expect(setCookie).toContain('apex.units=imperial');
  });

  it('atualiza profiles.measurement_system quando autenticado', async () => {
    const update = vi.fn().mockReturnValue({ eq: vi.fn().mockResolvedValue({ data: null, error: null }) });
    const from = vi.fn().mockReturnValue({ update });
    (createClient as ReturnType<typeof vi.fn>).mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'user-123' } } }),
      },
      from,
    });
    const req = new Request('http://localhost/api/locale', {
      method: 'POST',
      body: JSON.stringify({ measurement_system: 'imperial' }),
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(update).toHaveBeenCalledWith({ measurement_system: 'imperial' });
  });

  it('atualiza profiles.country quando autenticado', async () => {
    const update = vi.fn().mockReturnValue({ eq: vi.fn().mockResolvedValue({ data: null, error: null }) });
    const from = vi.fn().mockReturnValue({ update });
    (createClient as ReturnType<typeof vi.fn>).mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'user-123' } } }),
      },
      from,
    });
    const req = new Request('http://localhost/api/locale', {
      method: 'POST',
      body: JSON.stringify({ country: 'FR' }),
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(update).toHaveBeenCalledWith({ measurement_system: 'metric', country: 'FR' });
  });
});
