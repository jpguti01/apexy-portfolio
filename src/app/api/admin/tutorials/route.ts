import { NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';
import { generateTutorialEmbedding } from '@/lib/academy/embeddings';
import { resolveCurrentDoctorId } from '@/lib/academy/ownership';

export const dynamic = 'force-dynamic';

type AuthOk = {
  ok: true;
  role: 'admin' | 'doctor';
  userId: string;
  profileId: string;
};
type AuthErr = { ok: false; status: number; msg: string };

async function requireAdminOrDoctor(sb: SupabaseClient): Promise<AuthOk | AuthErr> {
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return { ok: false, status: 401, msg: 'unauthorized' };
  const { data: profile } = await sb.from('profiles').select('id, role').eq('user_id', user.id).single();
  const row = profile as { id: string; role?: string } | null;
  if (!row) return { ok: false, status: 404, msg: 'profile_not_found' };
  if (row.role !== 'admin' && row.role !== 'doctor') {
    return { ok: false, status: 403, msg: 'forbidden' };
  }
  return { ok: true, role: row.role, userId: user.id, profileId: row.id };
}

export async function GET(req: Request): Promise<NextResponse> {
  const sb = await createClient();
  const auth = await requireAdminOrDoctor(sb);
  if (!auth.ok) return NextResponse.json({ error: auth.msg }, { status: auth.status });

  const sbAny = untyped(sb);
  const { searchParams } = new URL(req.url);
  const audience = searchParams.get('audience');
  const kind = searchParams.get('kind');

  let q = sbAny.from('tutorials').select('*').order('created_at', { ascending: false });
  if (audience) q = q.eq('audience', audience);
  if (kind) q = q.eq('kind', kind);

  // Doctor vê apenas próprios tutoriais
  if (auth.role === 'doctor') {
    const currentDoctorId = await resolveCurrentDoctorId(sb, auth.userId);
    if (!currentDoctorId) {
      return NextResponse.json({ tutorials: [] });
    }
    q = q.eq('doctor_id', currentDoctorId);
  }

  const { data, error } = await q;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ tutorials: data ?? [] });
}

export async function POST(req: Request): Promise<NextResponse> {
  const sb = await createClient();
  const auth = await requireAdminOrDoctor(sb);
  if (!auth.ok) return NextResponse.json({ error: auth.msg }, { status: auth.status });

  let body: Record<string, unknown>;
  try { body = await req.json() as Record<string, unknown>; }
  catch { return NextResponse.json({ error: 'invalid body' }, { status: 400 }); }

  const required = ['slug', 'title', 'kind', 'audience', 'duration_sec'];
  for (const k of required) {
    if (body[k] === undefined || body[k] === null) {
      return NextResponse.json({ error: `${k} required` }, { status: 400 });
    }
  }

  // Generate embedding synchronously
  let embedding: number[] | null = null;
  try {
    embedding = await generateTutorialEmbedding({
      title: body.title as string,
      description: body.description as string | undefined,
      keywords: (body.keywords as string[] | undefined) ?? [],
    });
  } catch (err) {
    console.error('[academy/admin] embedding failed', err);
  }

  const sbAny = untyped(sb);
  const hasVideoSource = body.video_path || body.bunny_video_id;

  // Force doctor_id = self pra doctors. Admin pode passar qualquer doctor_id ou null.
  let effectiveDoctorId: string | null = null;
  if (auth.role === 'doctor') {
    const currentDoctorId = await resolveCurrentDoctorId(sb, auth.userId);
    if (!currentDoctorId) {
      return NextResponse.json({ error: 'doctor_record_not_found' }, { status: 403 });
    }
    effectiveDoctorId = currentDoctorId;
    // Doctor NÃO pode publicar direto — sempre cria como draft
    body.published_at = null;
  } else {
    effectiveDoctorId = (body.doctor_id as string | null | undefined) ?? null;
  }

  const insertData = {
    slug: body.slug,
    title: body.title,
    description: body.description ?? null,
    kind: body.kind,
    audience: body.audience,
    keywords: body.keywords ?? [],
    route_match: body.route_match ?? [],
    is_essential: !!body.is_essential,
    bunny_video_id: body.bunny_video_id ?? (hasVideoSource ? null : 'pending-upload'),
    bunny_thumbnail_url: body.bunny_thumbnail_url ?? null,
    video_path: body.video_path ?? null,
    video_mime: body.video_mime ?? null,
    video_size_bytes: body.video_size_bytes ?? null,
    thumbnail_path: body.thumbnail_path ?? null,
    qna_enabled: body.qna_enabled !== undefined ? !!body.qna_enabled : true,
    doctor_id: effectiveDoctorId,
    required_tier: body.required_tier ?? 'free',
    duration_sec: body.duration_sec,
    embedding,
    published_at: body.published_at ?? null,
  };

  const { data, error } = await sbAny.from('tutorials').insert(insertData).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ tutorial: data });
}
