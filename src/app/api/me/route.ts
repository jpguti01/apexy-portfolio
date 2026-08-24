import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { data: profile } = await supabase
    .from('profiles').select('id, role').eq('user_id', user.id).single();
  if (!profile) return NextResponse.json({ error: 'profile_not_found' }, { status: 404 });

  let tier: 'free' | 'pro' | 'master' = 'free';
  if (profile.role === 'patient') {
    const { data: patient } = await supabase
      .from('patients').select('subscription_tier').eq('profile_id', profile.id).maybeSingle();
    tier = (patient?.subscription_tier ?? 'free') as 'free' | 'pro' | 'master';
  }
  return NextResponse.json({ role: profile.role, tier });
}
