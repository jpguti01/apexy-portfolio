import { NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { requireRoleApi } from '@/lib/auth/require';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';
import { HormoneCareActionSchema, type HormoneCareAction } from '@/lib/hormone-care/schemas';
import type {
  HormoneCareData,
  HormoneCareProfile,
  HormoneCheckin,
  HormoneLabExam,
  HormoneTherapy,
} from '@/lib/hormone-care/types';

type Access = {
  patientId: string;
  birthDate: string | null;
  profileId: string;
  role: 'patient' | 'doctor';
};

function nullableText(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function isAdult(birthDate: string | null): boolean {
  if (!birthDate) return false;
  const birth = new Date(`${birthDate}T00:00:00Z`);
  if (Number.isNaN(birth.getTime())) return false;
  const today = new Date();
  let age = today.getUTCFullYear() - birth.getUTCFullYear();
  const beforeBirthday = today.getUTCMonth() < birth.getUTCMonth()
    || (today.getUTCMonth() === birth.getUTCMonth() && today.getUTCDate() < birth.getUTCDate());
  if (beforeBirthday) age -= 1;
  return age >= 18;
}

async function resolveAccess(
  supabase: SupabaseClient,
  role: 'patient' | 'doctor',
  profileId: string,
  requestedPatientId?: string,
): Promise<Access | null> {
  if (role === 'patient') {
    const { data } = await supabase
      .from('patients')
      .select('id, birth_date')
      .eq('profile_id', profileId)
      .maybeSingle();
    return data ? { patientId: data.id, birthDate: data.birth_date, profileId, role } : null;
  }

  if (!requestedPatientId) return null;
  const { data: doctor } = await supabase
    .from('doctors')
    .select('id')
    .eq('profile_id', profileId)
    .maybeSingle();
  if (!doctor) return null;

  const { data: patient } = await supabase
    .from('patients')
    .select('id, birth_date')
    .eq('id', requestedPatientId)
    .eq('assigned_doctor_id', doctor.id)
    .maybeSingle();
  return patient ? { patientId: patient.id, birthDate: patient.birth_date, profileId, role } : null;
}

async function loadCareData(supabase: SupabaseClient, patientId: string): Promise<HormoneCareData> {
  const db = untyped(supabase);
  const [profileResult, therapiesResult, checkinsResult, labExamsResult] = await Promise.all([
    db.from('hormone_care_profiles').select('*').eq('patient_id', patientId).maybeSingle(),
    db.from('hormone_therapies').select('*').eq('patient_id', patientId)
      .order('active', { ascending: false }).order('created_at', { ascending: false }).limit(50),
    db.from('hormone_checkins').select('*').eq('patient_id', patientId)
      .order('checkin_date', { ascending: false }).limit(60),
    db.from('lab_exams').select('id, patient_id, lab_name, exam_date, results, status').eq('patient_id', patientId)
      .order('exam_date', { ascending: false }).limit(12),
  ]);

  const error = profileResult.error ?? therapiesResult.error ?? checkinsResult.error ?? labExamsResult.error;
  if (error) throw error;
  return {
    profile: (profileResult.data ?? null) as HormoneCareProfile | null,
    therapies: (therapiesResult.data ?? []) as HormoneTherapy[],
    checkins: (checkinsResult.data ?? []) as HormoneCheckin[],
    labExams: (labExamsResult.data ?? []) as HormoneLabExam[],
  };
}

async function getAuthAndAccess(requestedPatientId?: string) {
  const auth = await requireRoleApi(['patient', 'doctor']);
  if (!auth.ok) return { error: NextResponse.json({ error: 'unauthorized' }, { status: auth.status }) } as const;

  const supabase = await createClient();
  const role = auth.ctx.profile.role as 'patient' | 'doctor';
  const access = await resolveAccess(supabase, role, auth.ctx.profile.id, requestedPatientId);
  if (!access) return { error: NextResponse.json({ error: 'patient_not_found' }, { status: 404 }) } as const;
  return { supabase, access } as const;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const requestedPatientId = url.searchParams.get('patientId') ?? undefined;
  const resolved = await getAuthAndAccess(requestedPatientId);
  if ('error' in resolved) return resolved.error;

  try {
    const data = await loadCareData(resolved.supabase, resolved.access.patientId);
    return NextResponse.json({ data, adultEligible: isAdult(resolved.access.birthDate) });
  } catch (error) {
    console.error('[hormone-care] load failed', error);
    return NextResponse.json({ error: 'load_failed' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  let body: HormoneCareAction;
  try {
    body = HormoneCareActionSchema.parse(await request.json());
  } catch {
    return NextResponse.json({ error: 'invalid_payload' }, { status: 400 });
  }

  const resolved = await getAuthAndAccess(body.patientId);
  if ('error' in resolved) return resolved.error;
  const { supabase, access } = resolved;
  if (!isAdult(access.birthDate)) {
    return NextResponse.json({ error: 'adult_only' }, { status: 403 });
  }

  const db = untyped(supabase);
  try {
    if (body.action === 'upsert_profile') {
      const { error } = await db.from('hormone_care_profiles').upsert({
        patient_id: access.patientId,
        pathway: body.pathway,
        status: 'active',
        medical_supervision: body.medicalSupervision,
        prescriber_name: nullableText(body.prescriberName),
        indication: nullableText(body.indication),
        started_on: body.startedOn ?? null,
        fertility_goal: body.fertilityGoal,
        sports_context: body.sportsContext,
        competitive_athlete: body.competitiveAthlete,
        consent_at: new Date().toISOString(),
        created_by: access.profileId,
        updated_by: access.profileId,
      }, { onConflict: 'patient_id' });
      if (error) throw error;

      if (body.pathway === 'no_hormone_use') {
        const { error: archiveError } = await db.from('hormone_therapies').update({
          active: false,
          ended_on: new Date().toISOString().slice(0, 10),
          updated_by: access.profileId,
        }).eq('patient_id', access.patientId).eq('active', true);
        if (archiveError) throw archiveError;
      }
    }

    if (body.action === 'add_therapy') {
      const { data: profile } = await db.from('hormone_care_profiles')
        .select('patient_id, pathway').eq('patient_id', access.patientId).maybeSingle();
      if (!profile) return NextResponse.json({ error: 'profile_required' }, { status: 409 });
      if (profile.pathway === 'no_hormone_use') {
        return NextResponse.json({ error: 'hormone_use_required' }, { status: 409 });
      }
      const { error } = await db.from('hormone_therapies').insert({
        patient_id: access.patientId,
        name: body.name,
        category: body.category,
        route: body.route,
        dose_value: body.doseValue ?? null,
        dose_unit: body.doseUnit ?? null,
        frequency_label: nullableText(body.frequencyLabel),
        medically_prescribed: body.medicallyPrescribed,
        started_on: body.startedOn ?? null,
        notes: nullableText(body.notes),
        created_by: access.profileId,
        updated_by: access.profileId,
      });
      if (error) throw error;
    }

    if (body.action === 'upsert_checkin') {
      const today = new Date().toISOString().slice(0, 10);
      if (body.date > today) return NextResponse.json({ error: 'future_checkin' }, { status: 400 });
      const { data: profile } = await db.from('hormone_care_profiles')
        .select('patient_id, pathway').eq('patient_id', access.patientId).maybeSingle();
      if (!profile) return NextResponse.json({ error: 'profile_required' }, { status: 409 });
      if (profile.pathway === 'no_hormone_use') {
        return NextResponse.json({ error: 'hormone_use_required' }, { status: 409 });
      }
      const { error } = await db.from('hormone_checkins').upsert({
        patient_id: access.patientId,
        checkin_date: body.date,
        energy: body.energy ?? null,
        mood: body.mood ?? null,
        libido: body.libido ?? null,
        sleep_quality: body.sleepQuality ?? null,
        recovery: body.recovery ?? null,
        systolic_bp: body.systolicBp ?? null,
        diastolic_bp: body.diastolicBp ?? null,
        symptoms: body.symptoms,
        notes: nullableText(body.notes),
        source: access.role,
        created_by: access.profileId,
      }, { onConflict: 'patient_id,checkin_date' });
      if (error) throw error;
    }

    if (body.action === 'archive_therapy') {
      const { error } = await db.from('hormone_therapies').update({
        active: false,
        ended_on: new Date().toISOString().slice(0, 10),
        updated_by: access.profileId,
      }).eq('id', body.therapyId).eq('patient_id', access.patientId);
      if (error) throw error;
    }

    const data = await loadCareData(supabase, access.patientId);
    return NextResponse.json({ data });
  } catch (error) {
    console.error('[hormone-care] mutation failed', error);
    return NextResponse.json({ error: 'save_failed' }, { status: 500 });
  }
}
