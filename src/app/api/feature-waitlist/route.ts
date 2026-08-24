import { NextResponse, type NextRequest } from 'next/server';
import { requireRoleApi } from '@/lib/auth/require';
import { createClient } from '@/lib/supabase/server';

const VALID_KEYS = new Set(['integrations', 'privacy', 'two-factor', 'price-benchmark']);

export async function POST(request: NextRequest) {
  const auth = await requireRoleApi(['doctor', 'admin']);
  if (!auth.ok) return NextResponse.json({ error: 'unauthorized' }, { status: auth.status });

  let body: { feature_key?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'JSON inválido' }, { status: 400 });
  }
  const key = body.feature_key?.trim();
  if (!key || !VALID_KEYS.has(key)) {
    return NextResponse.json({ error: 'feature_key inválido' }, { status: 400 });
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from('feature_waitlist')
    .upsert(
      { profile_id: auth.ctx.profile.id, feature_key: key },
      { onConflict: 'profile_id,feature_key' },
    );
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
