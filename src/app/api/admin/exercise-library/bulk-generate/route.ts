import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';
import { generateExerciseMetadata } from '@/lib/exercise-library/ai-generator';

export const dynamic = 'force-dynamic';
export const maxDuration = 300; // pode demorar com 10+ exercises

const MAX_BATCH = 15;

/**
 * POST /api/admin/exercise-library/bulk-generate
 *
 * Body: { names: string[] }
 *
 * Admin-only. Pra cada name não-duplicado, gera metadata via Claude +
 * INSERT na exercise_library com ai_review_status='ai_pending'.
 * Retorna { created, failed, skipped_duplicates }.
 *
 * Cap em MAX_BATCH (15) por request — pra batches maiores, paginar do client.
 */
export async function POST(req: Request): Promise<NextResponse> {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { data: profile } = await sb.from('profiles').select('role').eq('user_id', user.id).single();
  const role = (profile as { role?: string } | null)?.role;
  if (role !== 'admin') return NextResponse.json({ error: 'forbidden' }, { status: 403 });

  let body: { names?: string[] };
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: 'invalid body' }, { status: 400 }); }
  if (!Array.isArray(body.names) || body.names.length === 0) {
    return NextResponse.json({ error: 'names array required' }, { status: 400 });
  }
  if (body.names.length > MAX_BATCH) {
    return NextResponse.json({ error: `batch too large (max ${MAX_BATCH})` }, { status: 413 });
  }

  const sbAny = untyped(sb);

  // Check duplicates (case-insensitive) — exercise_library tem UNIQUE em (name, muscle_group, doctor_id)
  // mas pra bulk gen sem doctor_id (NULL), usamos lower(name) match.
  const dupCheck = await sbAny
    .from('exercise_library')
    .select('name')
    .is('doctor_id', null);
  const existingNames = new Set(
    ((dupCheck.data as { name: string }[] | null) ?? []).map((r) => r.name.toLowerCase()),
  );

  const results: {
    name: string;
    status: 'created' | 'skipped_duplicate' | 'failed';
    id?: string;
    error?: string;
    confidence?: number;
  }[] = [];

  for (const rawName of body.names) {
    const name = rawName.trim();
    if (!name) continue;
    if (existingNames.has(name.toLowerCase())) {
      results.push({ name, status: 'skipped_duplicate' });
      continue;
    }

    const genResult = await generateExerciseMetadata({ name });
    if (!genResult.ok) {
      results.push({ name, status: 'failed', error: genResult.error });
      continue;
    }

    const m = genResult.metadata;
    const insertRes = await sbAny
      .from('exercise_library')
      .insert({
        name,
        slug: m.slug,
        muscle_group: m.muscle_group,
        primary_muscles: m.primary_muscles,
        secondary_muscles: m.secondary_muscles,
        movement_pattern: m.movement_pattern,
        mechanic: m.mechanic,
        force_type: m.force_type,
        plane_of_motion: m.plane_of_motion,
        unilateral: m.unilateral,
        difficulty: m.difficulty,
        execution_steps: m.execution_steps,
        common_mistakes: m.common_mistakes,
        breathing_pattern: m.breathing_pattern,
        tempo_default: m.tempo_default,
        rpe_range: m.rpe_range,
        contraindications: m.contraindications,
        equipment: m.equipment,
        default_sets: m.default_sets,
        default_reps: m.default_reps,
        default_rest_seconds: m.default_rest_seconds,
        notes: m.notes,
        search_aliases: m.search_aliases,
        tags: m.tags,
        required_tier: m.suggested_tier,
        is_public: true,
        ai_generated_at: new Date().toISOString(),
        ai_model: 'claude-sonnet-4-6',
        ai_confidence: genResult.confidence,
        ai_review_status: 'ai_pending',
        ai_raw_response: { raw: genResult.raw.slice(0, 4000) } as never,
      })
      .select('id')
      .single();

    const inserted = insertRes as { data: { id?: string } | null; error: { message: string } | null };
    if (inserted.error || !inserted.data) {
      results.push({ name, status: 'failed', error: inserted.error?.message ?? 'insert_failed' });
    } else {
      existingNames.add(name.toLowerCase());
      results.push({
        name,
        status: 'created',
        id: inserted.data.id,
        confidence: genResult.confidence,
      });
    }
  }

  const created = results.filter((r) => r.status === 'created').length;
  const skipped = results.filter((r) => r.status === 'skipped_duplicate').length;
  const failed = results.filter((r) => r.status === 'failed').length;

  return NextResponse.json({
    ok: true,
    created,
    skipped_duplicates: skipped,
    failed,
    results,
  });
}
