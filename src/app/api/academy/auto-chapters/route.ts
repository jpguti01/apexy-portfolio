import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';
import { generateChapters } from '@/lib/academy/chapters';
import { checkTutorialOwnership, resolveCurrentDoctorId } from '@/lib/academy/ownership';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * POST /api/academy/auto-chapters
 *
 * Body: { tutorialId: string, replace?: boolean }
 *
 * Usa transcript_text + duration_sec do tutorial pra gerar capítulos via Claude.
 * Por default, é idempotente (não sobrescreve). Com replace:true, deleta os atuais.
 */
export async function POST(req: Request): Promise<NextResponse> {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { data: profile } = await sb.from('profiles').select('role').eq('user_id', user.id).single();
  const role = (profile as { role?: string } | null)?.role;
  if (role !== 'admin' && role !== 'doctor') {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }

  let body: { tutorialId?: string; replace?: boolean };
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: 'invalid body' }, { status: 400 }); }

  if (!body.tutorialId) {
    return NextResponse.json({ error: 'tutorialId required' }, { status: 400 });
  }

  const sbAny = untyped(sb);
  const tutRes = await sbAny
    .from('tutorials')
    .select('id, title, transcript_text, duration_sec, doctor_id')
    .eq('id', body.tutorialId)
    .maybeSingle();
  const tutorial = tutRes.data as {
    id: string; title: string;
    transcript_text: string | null; duration_sec: number;
    doctor_id: string | null;
  } | null;
  if (!tutorial) return NextResponse.json({ error: 'tutorial not found' }, { status: 404 });
  if (!tutorial.transcript_text) {
    return NextResponse.json({ error: 'tutorial has no transcript — run /api/academy/transcribe first' }, { status: 400 });
  }

  // Ownership guard — doctor só pode gerar chapters em próprios tutoriais
  const currentDoctorId = role === 'doctor' ? await resolveCurrentDoctorId(sb, user.id) : null;
  const ownership = checkTutorialOwnership({
    role,
    currentDoctorId,
    tutorialDoctorId: tutorial.doctor_id,
  });
  if (!ownership.ok) {
    return NextResponse.json({ error: ownership.error }, { status: ownership.status });
  }

  // Check existing chapters
  const existingRes = await sbAny
    .from('tutorial_chapters')
    .select('id', { count: 'exact', head: true })
    .eq('tutorial_id', tutorial.id);
  const existingCount = (existingRes as { count?: number | null }).count ?? 0;

  if (existingCount > 0 && !body.replace) {
    return NextResponse.json({ error: 'chapters_already_exist', hint: 'pass replace:true to overwrite' }, { status: 409 });
  }

  const result = await generateChapters(tutorial.transcript_text, tutorial.duration_sec, {
    tutorialTitle: tutorial.title,
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 502 });
  }

  if (existingCount > 0 && body.replace) {
    await sbAny.from('tutorial_chapters').delete().eq('tutorial_id', tutorial.id);
  }

  const inserts = result.chapters.map((c, idx) => ({
    tutorial_id: tutorial.id,
    title: c.title,
    slug: c.slug,
    start_sec: c.start_sec,
    end_sec: c.end_sec,
    position: idx,
  }));

  const ins = await sbAny.from('tutorial_chapters').insert(inserts);
  if ((ins as { error?: { message: string } | null }).error) {
    return NextResponse.json(
      { error: 'insert failed', detail: (ins as { error: { message: string } }).error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, chapters: result.chapters });
}
