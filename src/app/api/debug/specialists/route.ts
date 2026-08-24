/**
 * DEBUG endpoint — replica a query do /conta/escolher-especialista pra ver
 * o que o server component vê. Filtrado por user.id (só dono da conta vê).
 *
 * TEMPORÁRIO — remover quando achar a causa raiz do "Nenhum especialista".
 */
import { NextResponse } from 'next/server';
import { createAdminClient, createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (process.env.NODE_ENV === 'production' || process.env.ENABLE_DEBUG_ROUTES !== 'true') {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauth' }, { status: 401 });

  // Só permite pro paciente teste (segurança extra mesmo sendo debug)
  if (user.email !== 'joaopedroguti725+teste@gmail.com' && user.email !== 'joaopedroguti725@gmail.com') {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }

  const admin = createAdminClient();
  const { data: doctors, error } = await admin
    .from('doctors')
    .select(`
      id,
      specialty,
      accepting_master_patients,
      max_master_patients,
      doctor_settings (bio, photo_url, tagline, years_experience),
      profiles!inner (name, avatar_url, user_id)
    `)
    .eq('accepting_master_patients', true);

  return NextResponse.json({
    user_email: user.email,
    error,
    doctors_count: doctors?.length ?? 0,
    doctors: doctors?.map((d) => {
      const prof = Array.isArray(d.profiles) ? d.profiles[0] : d.profiles;
      return {
        id: d.id,
        specialty: d.specialty,
        accepting: d.accepting_master_patients,
        max: d.max_master_patients,
        name: prof?.name,
        user_id: prof?.user_id,
      };
    }),
  });
}
