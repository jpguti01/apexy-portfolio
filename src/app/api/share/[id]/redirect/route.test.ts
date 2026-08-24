// src/app/api/share/[id]/redirect/route.test.ts
//
// Cobertura para `GET /api/share/[id]/redirect` (alias `/s/<id>` via rewrite).
// Estratégia: mock dos colaboradores no boundary (`@/lib/tokens` e
// `@/lib/supabase/server`). O retorno de `registerClickWithClient` é
// configurado por teste para distinguir owner click, primeiro clique externo
// e cliques repetidos. O cliente Supabase é um stub que devolve a row do
// `share_links` (e secundariamente `content_items` ou `creator_profiles`)
// conforme o cenário.

import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/tokens', () => ({
  registerClickWithClient: vi.fn(),
  earnTokens: vi.fn(),
}));

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}));

import { NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { registerClickWithClient } from '@/lib/tokens';
import { GET } from './route';

const SHARE_ID = '11111111-1111-4111-8111-111111111111';

interface ShareLinkRow {
  surface: 'publication' | 'profile' | 'achievement';
  surface_id: string | null;
}

interface PubRow {
  slug: string;
}

interface CreatorRow {
  handle: string;
}

interface StubOptions {
  link: ShareLinkRow | null;
  pub?: PubRow | null;
  creator?: CreatorRow | null;
}

/**
 * Stub Supabase client matching the surfaces the route uses:
 *  - `from('share_links').select(...).eq(...).maybeSingle()`
 *  - `from('content_items').select(...).eq(...).maybeSingle()`
 *  - `from('creator_profiles').select(...).eq(...).maybeSingle()`
 */
function makeSb({ link, pub = null, creator = null }: StubOptions) {
  return {
    from: vi.fn().mockImplementation((table: string) => {
      if (table === 'share_links') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: vi.fn().mockResolvedValue({ data: link, error: null }),
            }),
          }),
        };
      }
      if (table === 'content_items') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: vi.fn().mockResolvedValue({ data: pub, error: null }),
            }),
          }),
        };
      }
      if (table === 'creator_profiles') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: vi.fn().mockResolvedValue({ data: creator, error: null }),
            }),
          }),
        };
      }
      throw new Error(`unexpected sb.from('${table}') in test`);
    }),
  };
}

function makeReq(ip: string = '8.8.8.8'): NextRequest {
  return new NextRequest(`http://localhost/api/share/${SHARE_ID}/redirect`, {
    method: 'GET',
    headers: { 'x-forwarded-for': ip },
  });
}

function makeCtx(id: string = SHARE_ID): { params: Promise<{ id: string }> } {
  return { params: Promise.resolve({ id }) };
}

beforeEach(() => {
  vi.mocked(createClient).mockReset();
  vi.mocked(registerClickWithClient).mockReset();
  // Default: register succeeds, no credit (covers most branches).
  vi.mocked(registerClickWithClient).mockResolvedValue({
    credited: false,
    was_first_unique_click: false,
  });
});

describe('GET /api/share/[id]/redirect', () => {
  it('redirects to /catalogo/c/<slug> for publication surface', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub is fine for the route's surface
      makeSb({
        link: { surface: 'publication', surface_id: 'pub-1' },
        pub: { slug: 'receita-fit' },
      })
    );
    const res = await GET(makeReq(), makeCtx());
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('http://localhost/catalogo/c/receita-fit');
    expect(registerClickWithClient).toHaveBeenCalledTimes(1);
  });

  it('redirects to /<handle> for profile surface', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({
        link: { surface: 'profile', surface_id: 'profile-uuid' },
        creator: { handle: 'joao' },
      })
    );
    const res = await GET(makeReq(), makeCtx());
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('http://localhost/joao');
  });

  it('redirects to /conquistas for achievement surface', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({
        link: { surface: 'achievement', surface_id: null },
      })
    );
    const res = await GET(makeReq(), makeCtx());
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('http://localhost/conquistas');
  });

  it('redirects to / when share_link does not exist', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ link: null })
    );
    const res = await GET(makeReq(), makeCtx());
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('http://localhost/');
  });

  it('still redirects when registerClickWithClient reports owner click (no credit)', async () => {
    // Owner click: registerClickWithClient retorna credited=false
    vi.mocked(registerClickWithClient).mockResolvedValue({
      credited: false,
      was_first_unique_click: false,
    });
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({
        link: { surface: 'achievement', surface_id: null },
      })
    );
    const res = await GET(makeReq('1.2.3.4'), makeCtx());
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('http://localhost/conquistas');
  });

  it('credits on first external click and still redirects', async () => {
    vi.mocked(registerClickWithClient).mockResolvedValue({
      credited: true,
      was_first_unique_click: true,
    });
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({
        link: { surface: 'publication', surface_id: 'pub-1' },
        pub: { slug: 'meu-treino' },
      })
    );
    const res = await GET(makeReq('8.8.8.8'), makeCtx());
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('http://localhost/catalogo/c/meu-treino');
    // Verifica que o IP foi propagado para o registrador.
    const args = vi.mocked(registerClickWithClient).mock.calls[0]!;
    expect(args[2]).toBe('8.8.8.8');
  });

  it('repeat click does not double-credit but still redirects', async () => {
    vi.mocked(registerClickWithClient).mockResolvedValue({
      credited: false,
      was_first_unique_click: false,
    });
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({
        link: { surface: 'publication', surface_id: 'pub-1' },
        pub: { slug: 'doces-fit' },
      })
    );
    const res = await GET(makeReq('8.8.8.8'), makeCtx());
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('http://localhost/catalogo/c/doces-fit');
  });

  it('falls back to / when publication slug lookup misses', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({
        link: { surface: 'publication', surface_id: 'pub-1' },
        pub: null,
      })
    );
    const res = await GET(makeReq(), makeCtx());
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('http://localhost/');
  });

  it('falls back to / when profile handle lookup misses', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({
        link: { surface: 'profile', surface_id: 'profile-uuid' },
        creator: null,
      })
    );
    const res = await GET(makeReq(), makeCtx());
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('http://localhost/');
  });

  it('uses x-real-ip when x-forwarded-for is absent', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ link: { surface: 'achievement', surface_id: null } })
    );
    const req = new NextRequest(`http://localhost/api/share/${SHARE_ID}/redirect`, {
      method: 'GET',
      headers: { 'x-real-ip': '4.4.4.4' },
    });
    await GET(req, makeCtx());
    const args = vi.mocked(registerClickWithClient).mock.calls[0]!;
    expect(args[2]).toBe('4.4.4.4');
  });

  it('falls back to 0.0.0.0 when no IP headers are present', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ link: { surface: 'achievement', surface_id: null } })
    );
    const req = new NextRequest(`http://localhost/api/share/${SHARE_ID}/redirect`, {
      method: 'GET',
    });
    await GET(req, makeCtx());
    const args = vi.mocked(registerClickWithClient).mock.calls[0]!;
    expect(args[2]).toBe('0.0.0.0');
  });
});
