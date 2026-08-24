import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { validateHandle } from '@/lib/catalog/handle';
import { z } from 'zod';

const Body = z.object({ handle: z.string(), displayName: z.string().min(2).max(60).optional() });

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const body = Body.safeParse(await req.json().catch(() => ({})));
  if (!body.success) return NextResponse.json({ error: 'invalid_body' }, { status: 400 });

  const v = validateHandle(body.data.handle);
  if (!v.ok)
    return NextResponse.json({ error: 'invalid_handle', reason: v.reason }, { status: 400 });

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, name')
    .eq('user_id', user.id)
    .single();
  if (!profile) return NextResponse.json({ error: 'no_profile' }, { status: 400 });

  if (body.data.displayName && body.data.displayName.trim() !== profile.name) {
    await supabase
      .from('profiles')
      .update({ name: body.data.displayName.trim() })
      .eq('id', profile.id);
  }

  const { error } = await supabase.from('creator_profiles').insert({
    profile_id: profile.id,
    handle: v.handle,
  });
  if (error) {
    if (error.code === '23505') return NextResponse.json({ error: 'handle_taken' }, { status: 409 });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, handle: v.handle });
}
