import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { requirePortal } from '@/lib/auth/require';
import { getDoctorIdFromProfile } from '@/lib/rewards';
import { generateApiToken, TOKEN_SCOPES, type TokenScope } from '@/lib/integrations/tokens';

export async function GET() {
  const { profile } = await requirePortal('doctor');
  const supabase = await createClient();
  const doctorId = await getDoctorIdFromProfile(supabase, profile.id);
  if (!doctorId) return NextResponse.json({ tokens: [] });

  const { data } = await supabase
    .from('api_tokens')
    .select('id, name, prefix, scopes, last_used_at, created_at, revoked_at')
    .eq('doctor_id', doctorId)
    .is('revoked_at', null)
    .order('created_at', { ascending: false });

  return NextResponse.json({ tokens: data ?? [] });
}

export async function POST(req: NextRequest) {
  const { profile } = await requirePortal('doctor');
  const supabase = await createClient();
  const doctorId = await getDoctorIdFromProfile(supabase, profile.id);
  if (!doctorId) {
    return NextResponse.json({ error: 'doctor_required' }, { status: 400 });
  }

  let body: { name?: string; scopes?: string[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'invalid_payload' }, { status: 400 });
  }

  const name = body.name?.trim();
  if (!name || name.length < 2 || name.length > 60) {
    return NextResponse.json({ error: 'Nome do token deve ter entre 2 e 60 caracteres.' }, { status: 400 });
  }

  const validScopes = TOKEN_SCOPES.map((s) => s.value) as readonly string[];
  const scopes = (body.scopes ?? ['read']).filter((s): s is TokenScope =>
    validScopes.includes(s),
  );
  if (scopes.length === 0) scopes.push('read');

  const { raw, prefix, hash } = generateApiToken();

  const { error } = await supabase.from('api_tokens').insert({
    doctor_id: doctorId,
    name,
    prefix,
    token_hash: hash,
    scopes,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ token: raw, prefix, scopes });
}
