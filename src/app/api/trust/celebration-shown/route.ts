import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function POST(): Promise<NextResponse> {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { data: rawProfile } = await sb.from('profiles').select('id').eq('user_id', user.id).single();
  const profile = (rawProfile ?? null) as { id: string } | null;
  if (!profile) return NextResponse.json({ error: 'profile not found' }, { status: 404 });

  // trust_tier_celebration_shown_at not in regen types yet
  const sbUntyped = sb as unknown as {
    from: (table: string) => {
      update: (data: Record<string, unknown>) => {
        eq: (col: string, val: string) => Promise<{ error: { message: string } | null }>;
      };
    };
  };
  const { error } = await sbUntyped
    .from('doctors')
    .update({ trust_tier_celebration_shown_at: new Date().toISOString() })
    .eq('profile_id', profile.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
