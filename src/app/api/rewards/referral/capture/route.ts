import { NextResponse, type NextRequest } from 'next/server';
import { REF_COOKIE, REF_COOKIE_MAX_AGE } from '@/lib/rewards/referral';

export const dynamic = 'force-dynamic';

/**
 * POST /api/rewards/referral/capture
 *
 * Body: { code: "APEX-XXXXX" }
 *
 * Seta cookie `apx_ref` por 90 dias. Visitante anônimo chega via link
 * compartilhado tipo /?ref=APEX-MARINA1234 e o landing page (ou um snippet
 * client-side simples) chama esse endpoint pra persistir o código.
 *
 * Não requer auth — é parte do tracking. Validação real do código acontece
 * no signup (captureReferralOnSignup).
 */
export async function POST(request: NextRequest) {
  let body: { code?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid_body' }, { status: 400 });
  }

  const code = body.code?.trim().toUpperCase() ?? '';
  if (!code || !/^APEX-[A-Z0-9]{4,16}$/.test(code)) {
    return NextResponse.json({ error: 'invalid_code' }, { status: 400 });
  }

  const res = NextResponse.json({ ok: true, code });
  res.cookies.set(REF_COOKIE, code, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: REF_COOKIE_MAX_AGE,
    path: '/',
  });
  return res;
}
