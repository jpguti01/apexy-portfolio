import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { validateHandle } from '@/lib/catalog/handle';

export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const raw = req.nextUrl.searchParams.get('h') ?? '';
  const v = validateHandle(raw);
  if (!v.ok) return NextResponse.json({ available: false, reason: v.reason });

  const { data } = await supabase
    .from('creator_profiles')
    .select('id')
    .eq('handle', v.handle)
    .maybeSingle();
  return NextResponse.json({ available: !data, handle: v.handle });
}
