import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';
import { requestUploadUrl } from '@/lib/bunny';
import {
  createVideoUploadUrl,
  createThumbnailUploadUrl,
} from '@/lib/academy/storage';
import { checkTutorialOwnership, resolveCurrentDoctorId } from '@/lib/academy/ownership';

export const dynamic = 'force-dynamic';

/**
 * POST /api/admin/tutorials/upload-url
 *
 * Body (Supabase mode, default):
 *   { tutorialId: string, kind: 'video' | 'thumbnail', ext?: string }
 *
 * Body (Bunny mode, legacy):
 *   { provider: 'bunny', title: string }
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

  let body: {
    provider?: 'supabase' | 'bunny';
    tutorialId?: string;
    kind?: 'video' | 'thumbnail';
    ext?: string;
    title?: string;
  };
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: 'invalid body' }, { status: 400 }); }

  // Legacy Bunny path — admin only (não dá pra checar ownership sem tutorialId)
  if (body.provider === 'bunny') {
    if (role !== 'admin') {
      return NextResponse.json({ error: 'forbidden — Bunny upload é admin-only' }, { status: 403 });
    }
    if (!body.title) return NextResponse.json({ error: 'title required' }, { status: 400 });
    try {
      const result = await requestUploadUrl(body.title);
      return NextResponse.json({ provider: 'bunny', ...result });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : 'bunny error' },
        { status: 500 }
      );
    }
  }

  // Default: Supabase Storage
  if (!body.tutorialId) {
    return NextResponse.json({ error: 'tutorialId required' }, { status: 400 });
  }
  const sbAny = untyped(sb);
  const tutRes = await sbAny
    .from('tutorials')
    .select('id, doctor_id')
    .eq('id', body.tutorialId)
    .maybeSingle();
  const tutorial = tutRes.data as { id: string; doctor_id: string | null } | null;
  if (!tutorial) {
    return NextResponse.json(
      { error: 'tutorial row must exist (create it first via POST /api/admin/tutorials)' },
      { status: 400 }
    );
  }

  // Ownership guard — doctor só pode upload em tutoriais que ele criou
  const currentDoctorId = role === 'doctor' ? await resolveCurrentDoctorId(sb, user.id) : null;
  const ownership = checkTutorialOwnership({
    role,
    currentDoctorId,
    tutorialDoctorId: tutorial.doctor_id,
  });
  if (!ownership.ok) {
    return NextResponse.json({ error: ownership.error }, { status: ownership.status });
  }

  const kind = body.kind ?? 'video';
  if (kind !== 'video' && kind !== 'thumbnail') {
    return NextResponse.json({ error: 'kind must be video|thumbnail' }, { status: 400 });
  }

  const result = kind === 'video'
    ? await createVideoUploadUrl(sb, body.tutorialId, body.ext ?? 'mp4')
    : await createThumbnailUploadUrl(sb, body.tutorialId, body.ext ?? 'jpg');

  if ('error' in result) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }
  return NextResponse.json({ provider: 'supabase', kind, ...result });
}
