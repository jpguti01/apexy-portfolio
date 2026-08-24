import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// POST /api/pwa/installed — registra que o paciente instalou o PWA e dispara achievements
export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });

  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle();
  if (!profile) return NextResponse.json({ ok: false }, { status: 404 });

  const now = new Date().toISOString();
  await supabase
    .from('profiles')
    .update({ pwa_installed_at: now })
    .eq('id', profile.id);

  const { data: patient } = await supabase
    .from('patients')
    .select('id')
    .eq('profile_id', profile.id)
    .maybeSingle();

  if (patient?.id) {
    try {
      const { checkAchievements } = await import('@/lib/achievements/check');
      await checkAchievements(supabase, patient.id, ['platform']);
    } catch (err) {
      console.error('[achievements] platform trigger falhou', err);
    }
  }

  return NextResponse.json({ ok: true });
}
