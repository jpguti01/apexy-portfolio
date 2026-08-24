// src/app/api/share/[id]/redirect/route.ts
//
// GET handler para `/s/<id>` (via rewrite em next.config.ts) e
// `/api/share/<id>/redirect` (forma canônica).
//
// Responsabilidades:
//   1. Registrar o clique em `share_link_clicks` (idempotente por IP).
//   2. Creditar o dono do link com tokens se for o primeiro clique externo.
//   3. Resolver a `surface` do `share_link` para a URL pública correta e
//      responder com `302`.
//
// Esta rota é deliberadamente pública (anon ou autenticado) — o `proxy.ts`
// inclui `/api/share/` no `PUBLIC_ROUTES` para que o middleware nunca
// redirecione para `/login`.

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { earnTokens, registerClickWithClient } from '@/lib/tokens';

function extractClientIp(req: NextRequest): string {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) {
    const first = fwd.split(',')[0]?.trim();
    if (first) return first;
  }
  const real = req.headers.get('x-real-ip');
  if (real && real.trim()) return real.trim();
  return '0.0.0.0';
}

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  const { id } = await ctx.params;
  const sb = await createClient();
  const ip = extractClientIp(req);

  // 1. Registra clique. Wrapping `earnTokens` com a assinatura esperada por
  //    `registerClickWithClient` mantém o tipo de `action` restrito aos dois
  //    valores válidos para esta rota (publication / conquest).
  await registerClickWithClient(sb, id, ip, (patientId, action, opts) =>
    earnTokens(patientId, action, opts)
  );

  // 2. Resolve target a partir do share_link.
  const { data: link } = await sb
    .from('share_links')
    .select('surface, surface_id')
    .eq('id', id)
    .maybeSingle();

  if (!link) {
    return NextResponse.redirect(new URL('/', req.url), { status: 302 });
  }

  let target = '/';

  if (link.surface === 'publication' && link.surface_id) {
    const { data: pub } = await sb
      .from('content_items')
      .select('slug')
      .eq('id', link.surface_id)
      .maybeSingle();
    if (pub?.slug) target = `/catalogo/c/${pub.slug}`;
  } else if (link.surface === 'profile' && link.surface_id) {
    const { data: cp } = await sb
      .from('creator_profiles')
      .select('handle')
      .eq('profile_id', link.surface_id)
      .maybeSingle();
    if (cp?.handle) target = `/${cp.handle}`;
  } else if (link.surface === 'achievement') {
    target = '/conquistas';
  }

  return NextResponse.redirect(new URL(target, req.url), { status: 302 });
}
