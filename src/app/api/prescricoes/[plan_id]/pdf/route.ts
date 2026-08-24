import { NextRequest, NextResponse } from 'next/server';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { requireRoleApi } from '@/lib/auth/require';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ plan_id: string }> }
) {
  try {
    return await handleDownload(request, context);
  } catch (err) {
    const isDev = process.env.NODE_ENV !== 'production';
    const message = err instanceof Error ? err.message : String(err);
    const stack = err instanceof Error ? err.stack : null;
    console.error('[PDF endpoint error]', err);
    return NextResponse.json(
      {
        error: 'Prescription render failed',
        ...(isDev ? { detail: message, stack } : {}),
      },
      { status: 500 }
    );
  }
}

async function handleDownload(
  request: NextRequest,
  context: { params: Promise<{ plan_id: string }> }
) {
  const { plan_id } = await context.params;

  const auth = await requireRoleApi(['doctor', 'admin', 'patient']);
  if (!auth.ok) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: auth.status });
  }

  const planType = request.nextUrl.searchParams.get('type');
  if (planType !== 'nutrition' && planType !== 'workout') {
    return NextResponse.json({ error: 'type deve ser nutrition ou workout' }, { status: 400 });
  }

  const admin = createAdminClient();
  const rls = await createClient();
  const { data: profile } = await rls.from('profiles').select('id').eq('user_id', auth.ctx.userId).single();

  const { generateQrDataUrl, resolveDoctorBrand } = await import('@/lib/pdf');

  // ===== Nutrition branch =====
  if (planType === 'nutrition') {
    const { data: plan } = await admin
      .from('nutrition_plans')
      .select('id, patient_id, doctor_id, title, valid_from, valid_until, source, updated_at, day_targets_json, shopping_list_json')
      .eq('id', plan_id)
      .single();
    if (!plan) return NextResponse.json({ error: 'Plano não encontrado' }, { status: 404 });

    if (auth.ctx.profile.role === 'patient') {
      const { data: patient } = await admin.from('patients').select('id').eq('profile_id', profile?.id ?? '').single();
      if (patient?.id !== plan.patient_id) return NextResponse.json({ error: 'Acesso negado' }, { status: 403 });
    } else if (auth.ctx.profile.role === 'doctor') {
      const { data: doctor } = await admin.from('doctors').select('id').eq('profile_id', profile?.id ?? '').single();
      if (doctor?.id !== plan.doctor_id) return NextResponse.json({ error: 'Acesso negado' }, { status: 403 });
    }

    const [patientRes, mealsRes, doctorRes] = await Promise.all([
      admin.from('patients').select('profiles!patients_profile_id_fkey (name, phone)').eq('id', plan.patient_id).single(),
      admin.from('nutrition_plan_meals').select('meal_type, time, foods_json').eq('plan_id', plan_id).order('sort_order', { ascending: true }),
      admin.from('doctors').select(`
        id, specialty, public_slug, public_city, public_consultation_mode,
        doctor_settings (photo_url, brand_logo_url, accent_color, tagline, bio, instagram_handle),
        profiles!doctors_profile_id_fkey (name, phone)
      `).eq('id', plan.doctor_id ?? '').single(),
    ]);

    const patientProf = Array.isArray(patientRes.data?.profiles) ? patientRes.data?.profiles[0] : patientRes.data?.profiles;
    const doctorData = doctorRes.data;
    const doctorSettings = Array.isArray(doctorData?.doctor_settings) ? doctorData?.doctor_settings[0] : doctorData?.doctor_settings;
    const doctorProf = Array.isArray(doctorData?.profiles) ? doctorData?.profiles[0] : doctorData?.profiles;
    const brand = resolveDoctorBrand(doctorSettings ?? null, doctorData ?? null);

    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://apexy.app').trim().replace(/\/+$/, '');
    const doctorPublicUrl = brand.publicSlug ? `${siteUrl}/d/${brand.publicSlug}` : null;
    const [doctorQr, apexyQr] = await Promise.all([
      doctorPublicUrl ? generateQrDataUrl(doctorPublicUrl) : Promise.resolve(null),
      generateQrDataUrl(`${siteUrl}?utm_source=pdf&utm_medium=prescription&utm_campaign=${plan_id}`),
    ]);

    const { renderNutritionPlanHtml } = await import('@/lib/pdf/html/nutrition-plan-html');

    const html = renderNutritionPlanHtml({
      plan: {
        title: plan.title,
        valid_from: plan.valid_from,
        valid_until: plan.valid_until,
        day_targets_json: plan.day_targets_json as { kcal?: number; protein_g?: number; carbs_g?: number; fat_g?: number } | null ?? null,
        shopping_list_json: plan.shopping_list_json as Array<{ category: string; items: Array<{ name: string; quantity?: string }> }> | null ?? null,
      },
      meals: (mealsRes.data ?? []).map((m) => ({
        meal_type: m.meal_type,
        time: m.time,
        foods_json: Array.isArray(m.foods_json) ? m.foods_json as Array<{ name?: string; weight_g?: number; grams?: number; protein_g?: number; carbs_g?: number; fat_g?: number; calories?: number; kcal?: number }> : [],
      })),
      patient: { name: patientProf?.name ?? 'paciente' },
      doctor: {
        name: doctorProf?.name ?? 'Especialista',
        credential: doctorData?.specialty === 'nutricionista' ? 'Nutricionista' : 'Profissional de Saúde',
        bio: doctorSettings?.bio ?? null,
        phone: doctorProf?.phone ?? null,
        instagram: doctorSettings?.instagram_handle ?? null,
        city: doctorData?.public_city ?? null,
        consultMode: doctorData?.public_consultation_mode ?? null,
        publicSlug: brand.publicSlug,
      },
      brand,
      qrCodes: { doctorPublicUrl, doctorQrDataUrl: doctorQr, apexyQrDataUrl: apexyQr },
      apexyAssets: {
        wordmarkUrl: `${siteUrl}/brand/apexy-wordmark-t.png`,
        iconUrl: `${siteUrl}/brand/apexy-icon-t.png`,
        iconBlackUrl: `${siteUrl}/brand/apexy-icon-black.svg`,
      },
      emittedAt: new Date(),
    });

    return new NextResponse(html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'private, no-store',
      },
    });
  }

  // ===== Workout branch =====
  if (planType === 'workout') {
    const { data: plan } = await admin
      .from('workout_plans')
      .select('id, patient_id, created_by, title, description, day_of_week')
      .eq('id', plan_id)
      .single();
    if (!plan) return NextResponse.json({ error: 'Plano não encontrado' }, { status: 404 });

    if (auth.ctx.profile.role === 'patient') {
      const { data: patient } = await admin.from('patients').select('id').eq('profile_id', profile?.id ?? '').single();
      if (patient?.id !== plan.patient_id) return NextResponse.json({ error: 'Acesso negado' }, { status: 403 });
    } else if (auth.ctx.profile.role === 'doctor') {
      if (plan.created_by !== profile?.id) return NextResponse.json({ error: 'Acesso negado' }, { status: 403 });
    }

    const [patientRes, exercisesRes, creatorRes] = await Promise.all([
      admin.from('patients').select('profiles!patients_profile_id_fkey (name, phone)').eq('id', plan.patient_id).single(),
      admin.from('workout_plan_exercises').select('name, sets, reps, rest_seconds, notes').eq('plan_id', plan_id),
      admin.from('profiles').select(`
        id, name, phone,
        doctors!doctors_profile_id_fkey (
          id, specialty, public_slug, public_city, public_consultation_mode,
          doctor_settings (photo_url, brand_logo_url, accent_color, tagline, bio, instagram_handle)
        )
      `).eq('id', plan.created_by ?? '').single(),
    ]);

    const patientProf = Array.isArray(patientRes.data?.profiles) ? patientRes.data?.profiles[0] : patientRes.data?.profiles;
    const creatorProf = creatorRes.data;
    const doctorRow = Array.isArray(creatorProf?.doctors) ? creatorProf?.doctors[0] : creatorProf?.doctors;
    const doctorSettings = Array.isArray(doctorRow?.doctor_settings) ? doctorRow?.doctor_settings[0] : doctorRow?.doctor_settings;
    const brand = resolveDoctorBrand(doctorSettings ?? null, doctorRow ?? null);

    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://apexy.app').trim().replace(/\/+$/, '');
    const doctorPublicUrl = brand.publicSlug ? `${siteUrl}/d/${brand.publicSlug}` : null;
    const [doctorQr, apexyQr] = await Promise.all([
      doctorPublicUrl ? generateQrDataUrl(doctorPublicUrl) : Promise.resolve(null),
      generateQrDataUrl(`${siteUrl}?utm_source=pdf&utm_medium=prescription&utm_campaign=${plan_id}`),
    ]);

    const { renderWorkoutPlanHtml } = await import('@/lib/pdf/html/workout-plan-html');

    const html = renderWorkoutPlanHtml({
      plan: { title: plan.title, description: plan.description, day_of_week: plan.day_of_week },
      exercises: (exercisesRes.data ?? []).map((e) => ({
        name: e.name,
        sets: e.sets ?? 0,
        reps: e.reps ?? '',
        rest_seconds: e.rest_seconds,
        notes: e.notes,
      })),
      patient: { name: patientProf?.name ?? 'paciente' },
      doctor: {
        name: creatorProf?.name ?? 'Personal',
        credential: doctorRow?.specialty === 'personal_trainer' ? 'Personal Trainer' : 'Profissional de Saúde',
        bio: doctorSettings?.bio ?? null,
        phone: creatorProf?.phone ?? null,
        instagram: doctorSettings?.instagram_handle ?? null,
        city: doctorRow?.public_city ?? null,
        consultMode: doctorRow?.public_consultation_mode ?? null,
        publicSlug: brand.publicSlug,
      },
      brand,
      qrCodes: { doctorPublicUrl, doctorQrDataUrl: doctorQr, apexyQrDataUrl: apexyQr },
      apexyAssets: {
        wordmarkUrl: `${siteUrl}/brand/apexy-wordmark-t.png`,
        iconUrl: `${siteUrl}/brand/apexy-icon-t.png`,
        iconBlackUrl: `${siteUrl}/brand/apexy-icon-black.svg`,
      },
      emittedAt: new Date(),
    });

    return new NextResponse(html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'private, no-store',
      },
    });
  }

  return NextResponse.json({ error: 'type inválido' }, { status: 400 });
}
