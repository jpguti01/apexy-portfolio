import { NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';
import { generateTutorialEmbedding } from '@/lib/academy/embeddings';
import { checkTutorialOwnership, resolveCurrentDoctorId } from '@/lib/academy/ownership';

export const dynamic = 'force-dynamic';

type Params = Promise<{ id: string }>;

type AuthCtx =
  | { ok: false; status: number; error: string }
  | { ok: true; role: 'admin' | 'doctor'; userId: string; profileId: string };

async function requireAdminOrDoctor(sb: SupabaseClient): Promise<AuthCtx> {
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return { ok: false, status: 401, error: 'unauthorized' };
  const { data: profile } = await sb.from('profiles').select('id, role').eq('user_id', user.id).single();
  const row = profile as { id: string; role?: string } | null;
  if (!row) return { ok: false, status: 404, error: 'profile_not_found' };
  if (row.role !== 'admin' && row.role !== 'doctor') {
    return { ok: false, status: 403, error: 'forbidden' };
  }
  return { ok: true, role: row.role, userId: user.id, profileId: row.id };
}

export async function GET(_req: Request, { params }: { params: Params }) {
  const { id } = await params;
  const sb = await createClient();
  const auth = await requireAdminOrDoctor(sb);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const sbAny = untyped(sb);
  const { data: tutorial } = await sbAny.from('tutorials').select('*').eq('id', id).maybeSingle();
  if (!tutorial) return NextResponse.json({ error: 'not found' }, { status: 404 });

  // Ownership guard pra doctor
  const tut = tutorial as { doctor_id: string | null };
  if (auth.role === 'doctor') {
    const currentDoctorId = await resolveCurrentDoctorId(sb, auth.userId);
    const own = checkTutorialOwnership({
      role: auth.role,
      currentDoctorId,
      tutorialDoctorId: tut.doctor_id,
    });
    if (!own.ok) return NextResponse.json({ error: own.error }, { status: own.status });
  }

  const { data: chapters } = await sbAny
    .from('tutorial_chapters').select('*').eq('tutorial_id', id).order('position');
  return NextResponse.json({ tutorial, chapters: chapters ?? [] });
}

const ADMIN_ONLY_FIELDS = new Set([
  // Reatribuição de ownership só admin
  'doctor_id',
  // Status global do tutorial
  'published_at',
  'archived_at',
]);

const COMMON_ALLOWED_FIELDS = [
  'slug', 'title', 'description', 'kind', 'audience', 'keywords', 'route_match',
  'is_essential', 'bunny_video_id', 'bunny_thumbnail_url', 'duration_sec',
  // Storage + IA
  'video_path', 'video_mime', 'video_size_bytes', 'thumbnail_path',
  'transcript_text', 'transcript_lang', 'transcript_vtt',
  'qna_enabled', 'required_tier',
];

export async function PATCH(req: Request, { params }: { params: Params }) {
  const { id } = await params;
  const sb = await createClient();
  const auth = await requireAdminOrDoctor(sb);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  let body: Record<string, unknown>;
  try { body = await req.json() as Record<string, unknown>; }
  catch { return NextResponse.json({ error: 'invalid body' }, { status: 400 }); }

  const sbAny = untyped(sb);

  // Carrega o tutorial pra checar ownership ANTES de qualquer mutation
  const { data: existingRow } = await sbAny
    .from('tutorials')
    .select('id, doctor_id, title, description, keywords')
    .eq('id', id)
    .maybeSingle();
  const existing = existingRow as {
    id: string; doctor_id: string | null;
    title?: string; description?: string | null; keywords?: string[];
  } | null;
  if (!existing) return NextResponse.json({ error: 'not found' }, { status: 404 });

  if (auth.role === 'doctor') {
    const currentDoctorId = await resolveCurrentDoctorId(sb, auth.userId);
    const own = checkTutorialOwnership({
      role: auth.role,
      currentDoctorId,
      tutorialDoctorId: existing.doctor_id,
    });
    if (!own.ok) return NextResponse.json({ error: own.error }, { status: own.status });
  }

  // Filtra fields permitidos por role
  const allowed = auth.role === 'admin'
    ? [...COMMON_ALLOWED_FIELDS, ...Array.from(ADMIN_ONLY_FIELDS)]
    : COMMON_ALLOWED_FIELDS;
  const updateData: Record<string, unknown> = {};
  for (const k of allowed) if (body[k] !== undefined) updateData[k] = body[k];

  // Detecta tentativa de doctor escrever em admin-only field
  if (auth.role === 'doctor') {
    for (const k of ADMIN_ONLY_FIELDS) {
      if (body[k] !== undefined) {
        return NextResponse.json(
          { error: `field '${k}' is admin-only` },
          { status: 403 }
        );
      }
    }
  }

  updateData.updated_at = new Date().toISOString();

  // Re-generate embedding if title/description/keywords changed
  if (body.title !== undefined || body.description !== undefined || body.keywords !== undefined) {
    const merged = {
      title: (body.title as string | undefined) ?? existing.title ?? '',
      description: (body.description as string | null | undefined) ?? existing.description,
      keywords: (body.keywords as string[] | undefined) ?? existing.keywords ?? [],
    };
    try {
      updateData.embedding = await generateTutorialEmbedding(merged);
    } catch (err) {
      console.error('[academy/admin/PATCH] embedding failed', err);
    }
  }

  const { error } = await sbAny.from('tutorials').update(updateData).eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: { params: Params }) {
  const { id } = await params;
  const sb = await createClient();
  const auth = await requireAdminOrDoctor(sb);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const sbAny = untyped(sb);

  // Ownership guard
  if (auth.role === 'doctor') {
    const { data: row } = await sbAny.from('tutorials').select('doctor_id').eq('id', id).maybeSingle();
    const t = row as { doctor_id: string | null } | null;
    if (!t) return NextResponse.json({ error: 'not found' }, { status: 404 });
    const currentDoctorId = await resolveCurrentDoctorId(sb, auth.userId);
    const own = checkTutorialOwnership({
      role: auth.role,
      currentDoctorId,
      tutorialDoctorId: t.doctor_id,
    });
    if (!own.ok) return NextResponse.json({ error: own.error }, { status: own.status });
  }

  // Soft delete via archived_at
  const { error } = await sbAny.from('tutorials').update({ archived_at: new Date().toISOString() }).eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
