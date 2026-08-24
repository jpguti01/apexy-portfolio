import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';
import { generateExerciseMetadata } from '@/lib/exercise-library/ai-generator';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * POST /api/admin/exercise-library/ai-suggest
 *
 * Body: { name: string, hint?: string, id?: string }
 *
 * Admin-only. Gera metadata sugerida via Claude e retorna sem persistir.
 * Caller decide se vai aplicar (POST .../[id]/apply-ai) ou criar nova row
 * (POST .../bulk-generate).
 *
 * Se `id` for passado, busca a row, gera com hint baseado no nome+muscle_group
 * atual e retorna proposta (front pode mostrar diff lado-a-lado).
 */
export async function POST(req: Request): Promise<NextResponse> {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { data: profile } = await sb.from('profiles').select('role').eq('user_id', user.id).single();
  const role = (profile as { role?: string } | null)?.role;
  if (role !== 'admin') return NextResponse.json({ error: 'forbidden' }, { status: 403 });

  let body: { name?: string; hint?: string; id?: string };
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: 'invalid body' }, { status: 400 }); }

  let name = body.name;
  let hint = body.hint;

  // Mode: existing row → reusa name + muscle_group como hint
  if (body.id && !name) {
    const sbAny = untyped(sb);
    const row = await sbAny
      .from('exercise_library')
      .select('name, muscle_group, equipment, notes')
      .eq('id', body.id)
      .maybeSingle();
    const exercise = row.data as {
      name: string; muscle_group: string; equipment: string | null; notes: string | null
    } | null;
    if (!exercise) return NextResponse.json({ error: 'exercise_not_found' }, { status: 404 });
    name = exercise.name;
    const hints: string[] = [];
    if (exercise.muscle_group) hints.push(`grupo muscular atual: ${exercise.muscle_group}`);
    if (exercise.equipment) hints.push(`equipamento atual: ${exercise.equipment}`);
    if (exercise.notes) hints.push(`notas existentes: ${exercise.notes.slice(0, 200)}`);
    hint = hints.join('. ');
  }

  if (!name) return NextResponse.json({ error: 'name or id required' }, { status: 400 });

  const result = await generateExerciseMetadata({ name, hint });
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 502 });

  return NextResponse.json({
    ok: true,
    name,
    metadata: result.metadata,
    confidence: result.confidence,
  });
}
