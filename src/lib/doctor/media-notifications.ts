import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { untyped } from '@/lib/supabase/untyped';

export const PATIENT_MEDIA_NOTIFICATION_TYPES = [
  'progress_photo_uploaded',
  'food_photo_uploaded',
  'workout_media_uploaded',
] as const;

export type PatientMediaNotificationType = (typeof PATIENT_MEDIA_NOTIFICATION_TYPES)[number];

export type PatientMediaCategory = 'meal' | 'progress' | 'workout' | 'exercise' | 'gym' | 'other';
export type PatientMediaKind = 'photo' | 'video';

export interface PatientMediaNotification {
  id: string;
  type: PatientMediaNotificationType;
  category: PatientMediaCategory;
  mediaKind: PatientMediaKind;
  title: string;
  summary: string;
  detail: string;
  patientId: string | null;
  patientName: string;
  patientAvatarUrl: string | null;
  mediaUrl: string | null;
  mediaAlt: string;
  href: string;
  sourceLabel: string;
  readAt: string | null;
  createdAt: string;
  isDemo?: boolean;
}

type NotificationTargetType =
  | 'food_log'
  | 'progress_photo'
  | 'patient_media_submission'
  | 'workout_completion';

interface NotificationRow {
  id: string;
  type: string;
  target_type: string | null;
  target_id: string | null;
  read_at: string | null;
  created_at: string;
  actor_id: string;
}

interface FoodLogRow {
  id: string;
  patient_id: string;
  logged_at: string;
  date: string;
  meal_slot: string;
  total_kcal: number;
  total_protein_g: number;
  total_carb_g: number;
  total_fat_g: number;
  confidence: string;
  source: string;
  photo_path: string | null;
  notes: string | null;
}

interface ProgressPhotoRow {
  id: string;
  patient_id: string;
  image_url: string;
  taken_at: string;
  angle: string;
  weight_kg: number | null;
  notes: string | null;
}

interface PatientMediaSubmissionRow {
  id: string;
  patient_id: string;
  category: PatientMediaCategory;
  media_kind: PatientMediaKind;
  storage_bucket: string | null;
  storage_path: string | null;
  public_url: string | null;
  title: string | null;
  notes: string | null;
  related_table: string | null;
  related_id: string | null;
  created_at: string;
}

interface WorkoutCompletionRow {
  id: string;
  patient_id: string;
  title: string | null;
  completed_at: string | null;
  duration_min: number | null;
  photo_url: string | null;
  notes: string | null;
}

interface ProfileRow {
  id: string;
  name: string | null;
  avatar_url: string | null;
}

interface PatientProfileRow {
  id: string;
  profile_id: string;
}

const mediaTypeSet = new Set<string>(PATIENT_MEDIA_NOTIFICATION_TYPES);

const MEAL_LABELS: Record<string, string> = {
  cafe: 'café da manhã',
  almoco: 'almoço',
  lanche: 'lanche',
  jantar: 'jantar',
  outro: 'refeição',
};

const CONFIDENCE_LABELS: Record<string, string> = {
  high: 'alta confiança',
  medium: 'confiança média',
  low: 'baixa confiança',
};

const ANGLE_LABELS: Record<string, string> = {
  front: 'frente',
  frontal: 'frente',
  side: 'lateral',
  lateral: 'lateral',
  back: 'costas',
  costas: 'costas',
  other: 'outro ângulo',
};

export function isPatientMediaNotificationType(type: string): type is PatientMediaNotificationType {
  return mediaTypeSet.has(type);
}

export async function notifyAssignedDoctorOfPatientMedia(
  sb: SupabaseClient<Database>,
  input: {
    patientId: string;
    actorProfileId: string;
    type: PatientMediaNotificationType;
    targetType: NotificationTargetType;
    targetId: string;
  },
): Promise<{ ok: true; doctorProfileId: string } | { ok: false; reason: string }> {
  const sbAny = untyped(sb);
  const { data: patient } = await sbAny
    .from('patients')
    .select('assigned_doctor_id')
    .eq('id', input.patientId)
    .maybeSingle();

  const doctorId = (patient as { assigned_doctor_id?: string | null } | null)?.assigned_doctor_id;
  if (!doctorId) return { ok: false, reason: 'no_assigned_doctor' };

  const { data: doctor } = await sbAny
    .from('doctors')
    .select('profile_id')
    .eq('id', doctorId)
    .maybeSingle();

  const doctorProfileId = (doctor as { profile_id?: string | null } | null)?.profile_id;
  if (!doctorProfileId) return { ok: false, reason: 'no_doctor_profile' };

  const { error } = await sbAny.from('notifications').insert({
    recipient_id: doctorProfileId,
    actor_id: input.actorProfileId,
    type: input.type,
    target_type: input.targetType,
    target_id: input.targetId,
  });

  if (error) return { ok: false, reason: error.message ?? 'insert_failed' };
  return { ok: true, doctorProfileId };
}

export async function listPatientMediaNotifications(
  sb: SupabaseClient<Database>,
  input: {
    doctorProfileId: string;
    isDemo?: boolean;
    limit?: number;
  },
): Promise<PatientMediaNotification[]> {
  const sbAny = untyped(sb);
  const { data } = await sbAny
    .from('notifications')
    .select('id, type, target_type, target_id, read_at, created_at, actor_id')
    .eq('recipient_id', input.doctorProfileId)
    .in('type', [...PATIENT_MEDIA_NOTIFICATION_TYPES])
    .order('created_at', { ascending: false })
    .limit(input.limit ?? 40);

  const rows = ((data ?? []) as NotificationRow[]).filter((row) =>
    isPatientMediaNotificationType(row.type),
  );

  const hydrated = await hydratePatientMediaNotifications(sb, rows);
  if (input.isDemo && hydrated.length === 0) return buildDemoPatientMediaNotifications();
  return hydrated;
}

export function buildDemoPatientMediaNotifications(now = new Date()): PatientMediaNotification[] {
  const iso = (minutesAgo: number) => new Date(now.getTime() - minutesAgo * 60_000).toISOString();

  return [
    {
      id: 'demo-media-meal-ana',
      type: 'food_photo_uploaded',
      category: 'meal',
      mediaKind: 'photo',
      title: 'Almoço enviado para revisão',
      summary: 'Ana Carolina enviou foto do almoço pelo Apex Vision.',
      detail: '542 kcal · 38g proteína · alta confiança',
      patientId: 'demo-ana',
      patientName: 'Ana Carolina Pereira',
      patientAvatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=ana-carolina',
      mediaUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80',
      mediaAlt: 'Prato colorido com refeição balanceada',
      href: '/cockpit/demo-ana?tab=nutricao',
      sourceLabel: 'Apex Vision',
      readAt: null,
      createdAt: iso(12),
      isDemo: true,
    },
    {
      id: 'demo-media-workout-roberto',
      type: 'workout_media_uploaded',
      category: 'exercise',
      mediaKind: 'video',
      title: 'Vídeo de execução para correção',
      summary: 'Roberto pediu revisão do agachamento livre.',
      detail: 'Série 3 · 8 reps · joelho instável na fase excêntrica',
      patientId: 'demo-roberto',
      patientName: 'Roberto Lima Souza',
      patientAvatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=roberto-lima',
      mediaUrl: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=900&q=80',
      mediaAlt: 'Pessoa treinando em academia com barra',
      href: '/cockpit/demo-roberto?tab=treino',
      sourceLabel: 'Prova de treino',
      readAt: null,
      createdAt: iso(31),
      isDemo: true,
    },
    {
      id: 'demo-media-progress-julia',
      type: 'progress_photo_uploaded',
      category: 'progress',
      mediaKind: 'photo',
      title: 'Foto de evolução adicionada',
      summary: 'Julia enviou nova foto lateral e peso atualizado.',
      detail: 'Lateral · 63,4 kg · comparação do ciclo atual',
      patientId: 'demo-julia',
      patientName: 'Julia Marques Rocha',
      patientAvatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=julia-marques',
      mediaUrl: 'https://images.unsplash.com/photo-1594381898411-846e7d193883?auto=format&fit=crop&w=900&q=80',
      mediaAlt: 'Ambiente de treino com acompanhamento físico',
      href: '/cockpit/demo-julia?tab=antropometria',
      sourceLabel: 'Evolução corporal',
      readAt: new Date(now.getTime() - 90 * 60_000).toISOString(),
      createdAt: iso(96),
      isDemo: true,
    },
  ];
}

async function hydratePatientMediaNotifications(
  sb: SupabaseClient<Database>,
  rows: NotificationRow[],
): Promise<PatientMediaNotification[]> {
  if (rows.length === 0) return [];

  const sbAny = untyped(sb);
  const foodIds = targetIds(rows, 'food_log');
  const progressIds = targetIds(rows, 'progress_photo');
  const submissionIds = targetIds(rows, 'patient_media_submission');
  const workoutIds = targetIds(rows, 'workout_completion');

  const foodMap = new Map<string, FoodLogRow>();
  const progressMap = new Map<string, ProgressPhotoRow>();
  const submissionMap = new Map<string, PatientMediaSubmissionRow>();
  const workoutMap = new Map<string, WorkoutCompletionRow>();

  if (foodIds.length > 0) {
    const { data } = await sbAny
      .from('food_logs')
      .select('id, patient_id, logged_at, date, meal_slot, total_kcal, total_protein_g, total_carb_g, total_fat_g, confidence, source, photo_path, notes')
      .in('id', foodIds);
    for (const row of (data ?? []) as FoodLogRow[]) foodMap.set(row.id, row);
  }

  if (progressIds.length > 0) {
    const { data } = await sbAny
      .from('progress_photos')
      .select('id, patient_id, image_url, taken_at, angle, weight_kg, notes')
      .in('id', progressIds);
    for (const row of (data ?? []) as ProgressPhotoRow[]) progressMap.set(row.id, row);
  }

  if (submissionIds.length > 0) {
    const { data } = await sbAny
      .from('patient_media_submissions')
      .select('id, patient_id, category, media_kind, storage_bucket, storage_path, public_url, title, notes, related_table, related_id, created_at')
      .in('id', submissionIds);
    for (const row of (data ?? []) as PatientMediaSubmissionRow[]) submissionMap.set(row.id, row);
  }

  if (workoutIds.length > 0) {
    const { data } = await sbAny
      .from('workout_completions')
      .select('id, patient_id, title, completed_at, duration_min, photo_url, notes')
      .in('id', workoutIds);
    for (const row of (data ?? []) as WorkoutCompletionRow[]) workoutMap.set(row.id, row);
  }

  const actorProfiles = await loadProfiles(sb, [...new Set(rows.map((row) => row.actor_id))]);
  const patientIds = new Set<string>();
  for (const row of foodMap.values()) patientIds.add(row.patient_id);
  for (const row of progressMap.values()) patientIds.add(row.patient_id);
  for (const row of submissionMap.values()) patientIds.add(row.patient_id);
  for (const row of workoutMap.values()) patientIds.add(row.patient_id);
  const patientProfiles = await loadPatientProfiles(sb, [...patientIds]);

  const output: PatientMediaNotification[] = [];
  for (const row of rows) {
    const actor = actorProfiles.get(row.actor_id) ?? null;
    const targetId = row.target_id;
    if (!targetId) continue;

    if (row.target_type === 'food_log') {
      const food = foodMap.get(targetId);
      if (!food) continue;
      const patient = patientProfiles.get(food.patient_id);
      output.push({
        id: row.id,
        type: 'food_photo_uploaded',
        category: 'meal',
        mediaKind: 'photo',
        title: 'Refeição enviada para revisão',
        summary: `${profileName(actor, patient)} enviou ${MEAL_LABELS[food.meal_slot] ?? 'refeição'} por foto.`,
        detail: `${round(food.total_kcal)} kcal · ${round(food.total_protein_g)}g proteína · ${CONFIDENCE_LABELS[food.confidence] ?? food.confidence}`,
        patientId: food.patient_id,
        patientName: profileName(actor, patient),
        patientAvatarUrl: actor?.avatar_url ?? patient?.avatar_url ?? null,
        mediaUrl: await signedOrPublicUrl(sb, 'meal-photos', food.photo_path),
        mediaAlt: `Foto de ${MEAL_LABELS[food.meal_slot] ?? 'refeição'} de ${profileName(actor, patient)}`,
        href: `/cockpit/${food.patient_id}?tab=nutricao`,
        sourceLabel: 'Apex Vision',
        readAt: row.read_at,
        createdAt: row.created_at,
      });
      continue;
    }

    if (row.target_type === 'progress_photo') {
      const photo = progressMap.get(targetId);
      if (!photo) continue;
      const patient = patientProfiles.get(photo.patient_id);
      const angle = ANGLE_LABELS[photo.angle] ?? photo.angle;
      const weight = photo.weight_kg ? ` · ${round(photo.weight_kg)} kg` : '';
      output.push({
        id: row.id,
        type: 'progress_photo_uploaded',
        category: 'progress',
        mediaKind: 'photo',
        title: 'Foto de evolução enviada',
        summary: `${profileName(actor, patient)} adicionou uma foto de evolução.`,
        detail: `${angle}${weight}${photo.notes ? ` · ${photo.notes}` : ''}`,
        patientId: photo.patient_id,
        patientName: profileName(actor, patient),
        patientAvatarUrl: actor?.avatar_url ?? patient?.avatar_url ?? null,
        mediaUrl: await signedOrPublicUrl(sb, 'body-photos', photo.image_url),
        mediaAlt: `Foto de evolução de ${profileName(actor, patient)}`,
        href: `/cockpit/${photo.patient_id}?tab=antropometria`,
        sourceLabel: 'Evolução corporal',
        readAt: row.read_at,
        createdAt: row.created_at,
      });
      continue;
    }

    if (row.target_type === 'patient_media_submission') {
      const submission = submissionMap.get(targetId);
      if (!submission) continue;
      const patient = patientProfiles.get(submission.patient_id);
      output.push({
        id: row.id,
        type: 'workout_media_uploaded',
        category: submission.category,
        mediaKind: submission.media_kind,
        title: submission.title ?? (submission.media_kind === 'video' ? 'Vídeo de treino enviado' : 'Foto de treino enviada'),
        summary: `${profileName(actor, patient)} enviou mídia para revisão do especialista.`,
        detail: submission.notes ?? labelForCategory(submission.category),
        patientId: submission.patient_id,
        patientName: profileName(actor, patient),
        patientAvatarUrl: actor?.avatar_url ?? patient?.avatar_url ?? null,
        mediaUrl: submission.public_url ?? await signedOrPublicUrl(sb, submission.storage_bucket, submission.storage_path),
        mediaAlt: `${submission.media_kind === 'video' ? 'Vídeo' : 'Foto'} de treino de ${profileName(actor, patient)}`,
        href: `/cockpit/${submission.patient_id}?tab=treino`,
        sourceLabel: labelForCategory(submission.category),
        readAt: row.read_at,
        createdAt: row.created_at,
      });
      continue;
    }

    if (row.target_type === 'workout_completion') {
      const workout = workoutMap.get(targetId);
      if (!workout) continue;
      const patient = patientProfiles.get(workout.patient_id);
      output.push({
        id: row.id,
        type: 'workout_media_uploaded',
        category: 'workout',
        mediaKind: 'photo',
        title: 'Foto de treino enviada',
        summary: `${profileName(actor, patient)} anexou prova visual ao treino.`,
        detail: `${workout.title ?? 'Treino'}${workout.duration_min ? ` · ${workout.duration_min} min` : ''}`,
        patientId: workout.patient_id,
        patientName: profileName(actor, patient),
        patientAvatarUrl: actor?.avatar_url ?? patient?.avatar_url ?? null,
        mediaUrl: workout.photo_url,
        mediaAlt: `Foto de treino de ${profileName(actor, patient)}`,
        href: `/cockpit/${workout.patient_id}?tab=treino`,
        sourceLabel: 'Prova de treino',
        readAt: row.read_at,
        createdAt: row.created_at,
      });
    }
  }

  return output;
}

async function loadProfiles(
  sb: SupabaseClient<Database>,
  ids: string[],
): Promise<Map<string, ProfileRow>> {
  if (ids.length === 0) return new Map();
  const { data } = await sb
    .from('profiles')
    .select('id, name, avatar_url')
    .in('id', ids);
  return new Map((data ?? []).map((profile) => [profile.id, profile]));
}

async function loadPatientProfiles(
  sb: SupabaseClient<Database>,
  patientIds: string[],
): Promise<Map<string, ProfileRow>> {
  if (patientIds.length === 0) return new Map();
  const { data: patients } = await sb
    .from('patients')
    .select('id, profile_id')
    .in('id', patientIds);
  const patientRows = (patients ?? []) as PatientProfileRow[];
  const profileIds = [...new Set(patientRows.map((patient) => patient.profile_id))];
  const profiles = await loadProfiles(sb, profileIds);
  return new Map(
    patientRows
      .map((patient) => {
        const profile = profiles.get(patient.profile_id);
        return profile ? [patient.id, profile] as const : null;
      })
      .filter((entry): entry is readonly [string, ProfileRow] => entry !== null),
  );
}

function targetIds(rows: NotificationRow[], targetType: NotificationTargetType): string[] {
  return [
    ...new Set(
      rows
        .filter((row) => row.target_type === targetType && row.target_id)
        .map((row) => row.target_id as string),
    ),
  ];
}

async function signedOrPublicUrl(
  sb: SupabaseClient<Database>,
  bucket: string | null | undefined,
  value: string | null | undefined,
): Promise<string | null> {
  if (!value) return null;
  if (/^https?:\/\//i.test(value) || value.startsWith('/')) return value;
  if (!bucket) return value;

  const { data, error } = await sb.storage.from(bucket).createSignedUrl(value, 60 * 60);
  if (error) return null;
  return data?.signedUrl ?? null;
}

function profileName(actor: ProfileRow | null, patient: ProfileRow | undefined): string {
  return actor?.name ?? patient?.name ?? 'Paciente';
}

function round(value: number): string {
  return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }).format(value);
}

function labelForCategory(category: PatientMediaCategory): string {
  const labels: Record<PatientMediaCategory, string> = {
    meal: 'Refeição',
    progress: 'Evolução corporal',
    workout: 'Prova de treino',
    exercise: 'Técnica de exercício',
    gym: 'Check-in na academia',
    other: 'Envio do paciente',
  };
  return labels[category];
}
