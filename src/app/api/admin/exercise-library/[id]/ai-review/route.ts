import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';

export const dynamic = 'force-dynamic';

type Params = Promise<{ id: string }>;

/**
 * POST /api/admin/exercise-library/[id]/ai-review
 *
 * Body: { action: 'approve' | 'reject' | 'edit', patch?: Record<string, unknown> }
 *
 * Admin-only. Move AI-generated row entre estados:
 * - approve → ai_review_status='ai_approved'
 * - reject → soft delete (ai_review_status='ai_rejected', podemos hard-delete via outro endpoint)
 * - edit → aplica patch + ai_review_status='ai_edited'
 */
export async function POST(req: Request, { params }: { params: Params }): Promise<NextResponse> {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { data: profile } = await sb.from('profiles').select('role').eq('user_id', user.id).single();
  if ((profile as { role?: string } | null)?.role !== 'admin') {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }

  const { id } = await params;
  let body: { action?: 'approve' | 'reject' | 'edit'; patch?: Record<string, unknown> };
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: 'invalid body' }, { status: 400 }); }

  const sbAny = untyped(sb);
  const rowRes = await sbAny
    .from('exercise_library')
    .select('id, ai_review_status')
    .eq('id', id)
    .maybeSingle();
  const row = rowRes.data as { id: string; ai_review_status: string } | null;
  if (!row) return NextResponse.json({ error: 'not_found' }, { status: 404 });

  if (row.ai_review_status === 'human_authored') {
    return NextResponse.json({ error: 'not_ai_generated' }, { status: 400 });
  }

  if (body.action === 'approve') {
    const { error } = await sbAny.from('exercise_library')
      .update({ ai_review_status: 'ai_approved' })
      .eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, status: 'ai_approved' });
  }

  if (body.action === 'reject') {
    const { error } = await sbAny.from('exercise_library')
      .update({ ai_review_status: 'ai_rejected', is_public: false })
      .eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, status: 'ai_rejected' });
  }

  if (body.action === 'edit') {
    if (!body.patch || typeof body.patch !== 'object') {
      return NextResponse.json({ error: 'patch required for edit' }, { status: 400 });
    }
    const allowedFields = new Set([
      'name','slug','muscle_group','primary_muscles','secondary_muscles',
      'movement_pattern','mechanic','force_type','plane_of_motion','unilateral',
      'difficulty','execution_steps','common_mistakes','breathing_pattern',
      'tempo_default','rpe_range','contraindications','equipment',
      'default_sets','default_reps','default_rest_seconds','notes',
      'search_aliases','tags','required_tier',
    ]);
    const update: Record<string, unknown> = {
      ai_review_status: 'ai_edited',
    };
    for (const [k, v] of Object.entries(body.patch)) {
      if (allowedFields.has(k)) update[k] = v;
    }
    const { error } = await sbAny.from('exercise_library').update(update).eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, status: 'ai_edited' });
  }

  return NextResponse.json({ error: 'action must be approve|reject|edit' }, { status: 400 });
}
