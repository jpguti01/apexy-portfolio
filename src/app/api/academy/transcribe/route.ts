import { NextResponse } from 'next/server';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';
import {
  transcribeWithWhisper,
  segmentsToVtt,
  isTranscribeError,
} from '@/lib/academy/transcribe';
import { TUTORIALS_BUCKET } from '@/lib/academy/storage';
import { checkTutorialOwnership, resolveCurrentDoctorId } from '@/lib/academy/ownership';

export const dynamic = 'force-dynamic';
export const maxDuration = 300; // Whisper pode demorar pra vídeo longo

/**
 * POST /api/academy/transcribe
 *
 * Body: { tutorialId: string, language?: string }
 *
 * Lê o video_path do bucket tutorials, manda pro Whisper, salva transcript_text
 * + transcript_vtt + transcript_lang. Idempotente (sobrescreve se rodar de novo).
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

  let body: { tutorialId?: string; language?: string };
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: 'invalid body' }, { status: 400 }); }

  if (!body.tutorialId) {
    return NextResponse.json({ error: 'tutorialId required' }, { status: 400 });
  }

  const sbAny = untyped(sb);
  const tutRes = await sbAny
    .from('tutorials')
    .select('id, video_path, doctor_id')
    .eq('id', body.tutorialId)
    .maybeSingle();
  const tutorial = tutRes.data as { id: string; video_path: string | null; doctor_id: string | null } | null;
  if (!tutorial) return NextResponse.json({ error: 'tutorial not found' }, { status: 404 });
  if (!tutorial.video_path) {
    return NextResponse.json({ error: 'tutorial has no Supabase video_path' }, { status: 400 });
  }

  // Ownership guard — doctor só pode transcrever próprios tutoriais
  const currentDoctorId = role === 'doctor' ? await resolveCurrentDoctorId(sb, user.id) : null;
  const ownership = checkTutorialOwnership({
    role,
    currentDoctorId,
    tutorialDoctorId: tutorial.doctor_id,
  });
  if (!ownership.ok) {
    return NextResponse.json({ error: ownership.error }, { status: ownership.status });
  }

  // Download video bytes via admin client (RLS protected bucket)
  const admin = createAdminClient();
  type StorageSb = {
    storage: { from: (b: string) => { download: (p: string) => Promise<{ data: Blob | null; error: unknown }> } };
  };
  const sbAdmin = admin as unknown as StorageSb;
  const { data: blob, error: dlErr } = await sbAdmin.storage.from(TUTORIALS_BUCKET).download(tutorial.video_path);
  if (dlErr || !blob) {
    return NextResponse.json(
      { error: 'failed to download video from storage', detail: dlErr instanceof Error ? dlErr.message : String(dlErr) },
      { status: 500 }
    );
  }
  const bytes = await blob.arrayBuffer();
  if (bytes.byteLength > 25 * 1024 * 1024) {
    // Whisper API limit é 25MB. Vídeos maiores precisam ffmpeg-extract de áudio.
    // Por ora, retorna erro com sugestão.
    return NextResponse.json(
      { error: 'video_too_large_for_whisper', detail: 'Whisper aceita até 25MB. Extraia o áudio (ex: ffmpeg -i video.mp4 -vn -ac 1 -ar 16000 audio.mp3) e suba o áudio em vez do vídeo.' },
      { status: 413 }
    );
  }

  const filename = tutorial.video_path.split('/').pop() ?? 'video.mp4';
  const result = await transcribeWithWhisper(bytes, filename, { language: body.language });
  if (isTranscribeError(result)) {
    return NextResponse.json({ error: result.error }, { status: result.status ?? 500 });
  }

  const vtt = segmentsToVtt(result.segments);
  await sbAny.from('tutorials').update({
    transcript_text: result.text,
    transcript_lang: result.language,
    transcript_vtt: vtt,
    duration_sec: Math.ceil(result.durationSec || 0) || undefined,
  }).eq('id', tutorial.id);

  return NextResponse.json({
    ok: true,
    transcriptLength: result.text.length,
    durationSec: result.durationSec,
    language: result.language,
    segmentsCount: result.segments.length,
  });
}
