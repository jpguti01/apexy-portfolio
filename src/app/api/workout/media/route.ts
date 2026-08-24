import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { notifyAssignedDoctorOfPatientMedia } from '@/lib/doctor/media-notifications';
import { untyped } from '@/lib/supabase/untyped';

export const runtime = 'nodejs';

const IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const VIDEO_MIME = new Set(['video/mp4', 'video/webm', 'video/quicktime']);
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

const FormSchema = z.object({
  completion_id: z.string().uuid().optional(),
  plan_id: z.string().uuid().optional(),
  category: z.enum(['workout', 'exercise', 'gym', 'other']).default('workout'),
  title: z.string().max(140).optional(),
  notes: z.string().max(1000).optional(),
});

type WorkoutCompletion = {
  id: string;
  patient_id: string;
  plan_id: string | null;
  title: string | null;
};

function extensionFor(mime: string): string {
  if (mime === 'image/png') return 'png';
  if (mime === 'image/webp') return 'webp';
  if (mime === 'video/webm') return 'webm';
  if (mime === 'video/quicktime') return 'mov';
  if (mime === 'video/mp4') return 'mp4';
  return 'jpg';
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const sbAny = untyped(supabase);

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .single();
  if (!profile) return NextResponse.json({ error: 'no_profile' }, { status: 404 });

  const { data: patient } = await supabase
    .from('patients')
    .select('id, assigned_doctor_id')
    .eq('profile_id', profile.id)
    .maybeSingle();
  if (!patient) return NextResponse.json({ error: 'no_patient' }, { status: 404 });

  const form = await request.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: 'invalid_form' }, { status: 400 });

  const parsed = FormSchema.safeParse({
    completion_id: form.get('completion_id')?.toString() || undefined,
    plan_id: form.get('plan_id')?.toString() || undefined,
    category: form.get('category')?.toString() || undefined,
    title: form.get('title')?.toString() || undefined,
    notes: form.get('notes')?.toString() || undefined,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_meta', issues: parsed.error.issues }, { status: 400 });
  }

  const file = form.get('file');
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: 'no_file' }, { status: 400 });
  }

  const isImage = IMAGE_MIME.has(file.type);
  const isVideo = VIDEO_MIME.has(file.type);
  if (!isImage && !isVideo) {
    return NextResponse.json({ error: 'invalid_mime' }, { status: 400 });
  }
  if (isImage && file.size > MAX_IMAGE_BYTES) {
    return NextResponse.json({ error: 'file_too_large' }, { status: 413 });
  }
  if (isVideo && file.size > MAX_VIDEO_BYTES) {
    return NextResponse.json({ error: 'file_too_large' }, { status: 413 });
  }

  const completion = await resolveCompletion(sbAny, {
    completionId: parsed.data.completion_id,
    planId: parsed.data.plan_id,
    patientId: patient.id,
  });
  if (!completion) {
    return NextResponse.json({ error: 'completion_not_found' }, { status: 404 });
  }

  const ext = extensionFor(file.type);
  const storageBucket = isImage ? 'workout-photos' : 'patient-media';
  const storagePath = isImage
    ? `${patient.id}/${crypto.randomUUID()}.${ext}`
    : `${patient.id}/workout/${crypto.randomUUID()}.${ext}`;
  const uploadBuffer = Buffer.from(await file.arrayBuffer());
  const uploadedPaths: Array<{ bucket: string; path: string }> = [];

  try {
    const { error: uploadError } = await supabase.storage
      .from(storageBucket)
      .upload(storagePath, uploadBuffer, { contentType: file.type, cacheControl: '31536000', upsert: false });

    if (uploadError) {
      return NextResponse.json({ error: 'upload_failed', detail: uploadError.message }, { status: 500 });
    }
    uploadedPaths.push({ bucket: storageBucket, path: storagePath });

    const publicUrl = isImage
      ? supabase.storage.from(storageBucket).getPublicUrl(storagePath).data.publicUrl
      : null;

    if (isImage) {
      const { error: updateError } = await supabase
        .from('workout_completions')
        .update({ photo_url: publicUrl })
        .eq('id', completion.id)
        .eq('patient_id', patient.id);

      if (updateError) {
        await cleanupUploads(supabase, uploadedPaths);
        return NextResponse.json({ error: 'completion_update_failed', detail: updateError.message }, { status: 500 });
      }
    }

    const { data: submission, error: insertError } = await sbAny
      .from('patient_media_submissions')
      .insert({
        patient_id: patient.id,
        doctor_id: patient.assigned_doctor_id,
        submitted_by_profile_id: profile.id,
        category: parsed.data.category,
        media_kind: isVideo ? 'video' : 'photo',
        storage_bucket: storageBucket,
        storage_path: storagePath,
        public_url: publicUrl,
        title: parsed.data.title ?? (isVideo ? 'Vídeo de treino enviado' : 'Foto de treino enviada'),
        notes: parsed.data.notes ?? null,
        related_table: 'workout_completions',
        related_id: completion.id,
      })
      .select('id, media_kind, category, title, created_at')
      .single();

    if (insertError || !submission) {
      await cleanupUploads(supabase, uploadedPaths);
      return NextResponse.json({ error: 'submission_insert_failed', detail: insertError?.message }, { status: 500 });
    }

    const notification = await notifyAssignedDoctorOfPatientMedia(supabase, {
      patientId: patient.id,
      actorProfileId: profile.id,
      type: 'workout_media_uploaded',
      targetType: 'patient_media_submission',
      targetId: submission.id,
    });
    if (!notification.ok) {
      console.warn('[workout-media] notify doctor skipped', notification.reason);
    }

    return NextResponse.json({
      submission,
      completion_id: completion.id,
      media_kind: isVideo ? 'video' : 'photo',
      public_url: publicUrl,
    }, { status: 201 });
  } catch (error) {
    await cleanupUploads(supabase, uploadedPaths);
    const message = error instanceof Error ? error.message : 'unknown';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

async function cleanupUploads(
  supabase: Awaited<ReturnType<typeof createClient>>,
  uploads: Array<{ bucket: string; path: string }>,
) {
  for (const uploaded of uploads) {
    try {
      await supabase.storage.from(uploaded.bucket).remove([uploaded.path]);
    } catch {
      // best-effort cleanup
    }
  }
}

async function resolveCompletion(
  sbAny: ReturnType<typeof untyped>,
  input: { completionId?: string; planId?: string; patientId: string },
): Promise<WorkoutCompletion | null> {
  if (input.completionId) {
    const { data } = await sbAny
      .from('workout_completions')
      .select('id, patient_id, plan_id, title')
      .eq('id', input.completionId)
      .eq('patient_id', input.patientId)
      .maybeSingle();
    return (data as WorkoutCompletion | null) ?? null;
  }

  if (!input.planId) return null;
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const { data } = await sbAny
    .from('workout_completions')
    .select('id, patient_id, plan_id, title')
    .eq('patient_id', input.patientId)
    .eq('plan_id', input.planId)
    .gte('completed_at', todayStart.toISOString())
    .order('completed_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  return (data as WorkoutCompletion | null) ?? null;
}
