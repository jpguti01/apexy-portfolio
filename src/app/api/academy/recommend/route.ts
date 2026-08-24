import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';
import { recommendTutorials } from '@/lib/academy/recommend';

export const dynamic = 'force-dynamic';

/**
 * GET /api/academy/recommend?route_match=/refeicoes/criar&limit=20
 *
 * Retorna lista ordenada de tutoriais recomendados pro user atual.
 * Filtra por audience (role), tier, watched-completed. Pondera essencial,
 * specialist, continue-watching.
 */
export async function GET(req: Request): Promise<NextResponse> {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { data: profile } = await sb.from('profiles').select('id, role').eq('user_id', user.id).single();
  if (!profile) return NextResponse.json({ error: 'profile not found' }, { status: 404 });
  const profileTyped = profile as { id: string; role: 'patient' | 'doctor' | 'admin' };

  const { searchParams } = new URL(req.url);
  const routeMatch = searchParams.get('route_match');
  const limit = Math.min(50, Math.max(1, Number(searchParams.get('limit') ?? 20)));
  const audienceParam = searchParams.get('audience');
  const audience = audienceParam === 'doctor' || audienceParam === 'patient'
    ? audienceParam
    : (profileTyped.role === 'doctor' ? 'doctor' : 'patient');

  // Resolve assigned_doctor_id (pacientes) pra boost "from your specialist"
  let assignedDoctorId: string | null = null;
  if (profileTyped.role === 'patient') {
    const sbAny = untyped(sb);
    const patRes = await sbAny
      .from('patients')
      .select('assigned_doctor_id')
      .eq('profile_id', profileTyped.id)
      .maybeSingle();
    assignedDoctorId = (patRes.data as { assigned_doctor_id?: string | null } | null)?.assigned_doctor_id ?? null;
  }

  const recommendations = await recommendTutorials({
    supabase: sb,
    profileId: profileTyped.id,
    role: profileTyped.role,
    audience,
    assignedDoctorId,
    routeMatch,
    limit,
  });

  return NextResponse.json({ ok: true, recommendations });
}
