import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { requireRoleApi } from "@/lib/auth/require";
import { getAllowedPrescriptionTabs } from "@/lib/doctor/prescription-access";
import { notifyPatientPlanChange } from "@/lib/prescriptions/plan-change-notifications";

type Action = "duplicate" | "archive" | "delete" | "send_whatsapp";
type PlanType = "nutrition" | "workout";

interface Body { action: Action; plan_type: PlanType; plan_id: string; title?: string }

export async function POST(request: NextRequest) {
  const auth = await requireRoleApi(["doctor", "admin"]);
  if (!auth.ok) return NextResponse.json({ error: auth.status === 401 ? "Não autorizado" : "Acesso negado" }, { status: auth.status });

  let body: Body;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "JSON inválido" }, { status: 400 }); }

  const { action, plan_type, plan_id, title } = body;
  if (!action || !plan_type || !plan_id) return NextResponse.json({ error: "Campos obrigatórios faltando" }, { status: 400 });
  if (plan_type !== "nutrition" && plan_type !== "workout") return NextResponse.json({ error: "plan_type inválido" }, { status: 400 });

  const rls = await createClient();
  const { data: profile } = await rls.from("profiles").select("id").eq("user_id", auth.ctx.userId).single();
  const { data: doctor } = await rls.from("doctors").select("id, specialty").eq("profile_id", profile?.id ?? "").maybeSingle();
  const myDoctorId = doctor?.id ?? null;

  // Gate por especialidade: especialidade do caller decide quais plan_types pode acessar.
  // Admin (sem linha em doctors) → specialty=null → fallback general → permite ambos.
  const allowed = getAllowedPrescriptionTabs(doctor?.specialty ?? null);
  if (!allowed.includes(plan_type)) {
    return NextResponse.json({ error: "Sua especialidade não permite essa prescrição." }, { status: 403 });
  }

  const admin = createAdminClient();

  if (plan_type === "nutrition") {
    const { data: plan } = await admin.from("nutrition_plans").select("id, patient_id, doctor_id, title, valid_from, valid_until, source, updated_at, day_targets_json, shopping_list_json").eq("id", plan_id).single();
    if (!plan) return NextResponse.json({ error: "Plano não encontrado" }, { status: 404 });
    if (auth.ctx.profile.role === "doctor" && plan.doctor_id !== myDoctorId) return NextResponse.json({ error: "Acesso negado" }, { status: 403 });

    if (action === "delete") {
      const { error } = await admin.from("nutrition_plans").delete().eq("id", plan_id);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true });
    }

    if (action === "archive") {
      const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
      const { error } = await admin.from("nutrition_plans").update({ valid_until: yesterday.toISOString().split("T")[0] }).eq("id", plan_id);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true });
    }

    if (action === "duplicate") {
      const { data: meals } = await admin.from("nutrition_plan_meals").select("meal_type, time, foods_json, observations, sort_order").eq("plan_id", plan_id).order("sort_order", { ascending: true });
      const today = new Date().toISOString().split("T")[0];
      const { data: newPlan, error: planError } = await admin.from("nutrition_plans").insert({
        doctor_id: plan.doctor_id, patient_id: plan.patient_id,
        title: title?.trim() || `${plan.title} (cópia)`,
        valid_from: today, valid_until: null, source: plan.source ?? "specialist",
      }).select("id").single();

      if (planError || !newPlan) return NextResponse.json({ error: planError?.message ?? "Erro" }, { status: 500 });

      if (meals && meals.length > 0) {
        const rows = meals.map((m) => ({
          plan_id: newPlan.id, meal_type: m.meal_type, time: m.time,
          foods_json: m.foods_json, observations: m.observations, sort_order: m.sort_order,
        }));
        const { error: mealsError } = await admin.from("nutrition_plan_meals").insert(rows);
        if (mealsError) {
          await admin.from("nutrition_plans").delete().eq("id", newPlan.id);
          return NextResponse.json({ error: mealsError.message }, { status: 500 });
        }
      }
      try {
        await notifyPatientPlanChange(admin, {
          patientId: plan.patient_id,
          planId: newPlan.id,
          kind: "nutrition",
          changeType: "updated",
          planTitle: title?.trim() || `${plan.title} (copia)`,
          sourcePlanId: plan.id,
          actorProfileId: auth.ctx.profile.id,
        });
      } catch (err) {
        console.warn("[prescricoes/duplicate] nutrition notification failed", err);
      }
      return NextResponse.json({ ok: true, new_plan_id: newPlan.id });
    }

    if (action === "send_whatsapp") {
      // Dynamic imports pra evitar bundle do react-pdf no edge
      const [{ renderNutritionPdf, generateQrDataUrl, resolveDoctorBrand, pdfCacheGet, pdfCacheSet, pdfCacheKey }, { sendMedia }] = await Promise.all([
        import('@/lib/pdf'),
        import('@/lib/whatsapp/evolution'),
      ]);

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
      const phone = patientProf?.phone;
      const patientName = patientProf?.name ?? 'paciente';
      if (!phone) return NextResponse.json({ error: 'Paciente sem telefone cadastrado.' }, { status: 412 });

      const doctorData = doctorRes.data;
      const doctorSettings = Array.isArray(doctorData?.doctor_settings) ? doctorData?.doctor_settings[0] : doctorData?.doctor_settings;
      const doctorProf = Array.isArray(doctorData?.profiles) ? doctorData?.profiles[0] : doctorData?.profiles;
      const doctorName = doctorProf?.name ?? 'Especialista';
      const specialty = doctorData?.specialty ?? 'nutricionista';
      const credentialLabel = specialty === 'nutricionista' ? 'Nutricionista' : 'Profissional de Saúde';

      const brand = resolveDoctorBrand(doctorSettings ?? null, doctorData ?? null);

      const cacheKey = pdfCacheKey('nutrition', plan_id, plan.updated_at ?? null);
      let pdfBuffer = pdfCacheGet(cacheKey);

      if (!pdfBuffer) {
        const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://apexy.app').trim().replace(/\/+$/, '');
        const doctorPublicUrl = brand.publicSlug ? `${siteUrl}/d/${brand.publicSlug}` : null;
        const [doctorQr, apexyQr] = await Promise.all([
          doctorPublicUrl ? generateQrDataUrl(doctorPublicUrl) : Promise.resolve(null),
          generateQrDataUrl(`${siteUrl}?utm_source=pdf&utm_medium=prescription&utm_campaign=${plan_id}`),
        ]);

        pdfBuffer = await renderNutritionPdf({
          plan: {
            title: plan.title,
            valid_from: plan.valid_from,
            valid_until: plan.valid_until,
            day_targets_json: (plan as { day_targets_json?: unknown }).day_targets_json as { kcal?: number; protein_g?: number; carbs_g?: number; fat_g?: number } | null ?? null,
            shopping_list_json: (plan as { shopping_list_json?: unknown }).shopping_list_json as Array<{ category: string; items: Array<{ name: string; quantity?: string }> }> | null ?? null,
          },
          meals: (mealsRes.data ?? []).map((m) => ({
            meal_type: m.meal_type,
            time: m.time,
            foods_json: Array.isArray(m.foods_json) ? m.foods_json as Array<{ name?: string; weight_g?: number; grams?: number; protein_g?: number; carbs_g?: number; fat_g?: number; calories?: number; kcal?: number }> : [],
          })),
          patient: { name: patientName },
          doctor: {
            name: doctorName,
            credential: credentialLabel,
            bio: doctorSettings?.bio ?? null,
            phone: doctorProf?.phone ?? null,
            instagram: doctorSettings?.instagram_handle ?? null,
            city: doctorData?.public_city ?? null,
            consultMode: doctorData?.public_consultation_mode ?? null,
            publicSlug: brand.publicSlug,
          },
          brand,
          qrCodes: {
            doctorPublicUrl,
            doctorQrDataUrl: doctorQr,
            apexyQrDataUrl: apexyQr,
          },
          emittedAt: new Date(),
        });

        pdfCacheSet(cacheKey, pdfBuffer);
      }

      const firstName = patientName.split(' ')[0];
      const caption = `Olá, ${firstName}! Seu plano nutricional está em anexo. Qualquer dúvida me chama!`;
      const safeFilename = `Plano_Nutricional_${patientName.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.pdf`;

      try {
        await sendMedia({
          phone,
          mediaBase64: pdfBuffer.toString('base64'),
          mimetype: 'application/pdf',
          filename: safeFilename,
          caption,
          mediatype: 'document',
        });
      } catch (err) {
        return NextResponse.json({ error: `Falha WhatsApp: ${String(err)}` }, { status: 502 });
      }

      return NextResponse.json({ ok: true, sent_to: phone });
    }
  }

  if (plan_type === "workout") {
    const { data: plan } = await admin.from("workout_plans").select("id, patient_id, created_by, title, description, day_of_week").eq("id", plan_id).single();
    if (!plan) return NextResponse.json({ error: "Plano não encontrado" }, { status: 404 });
    if (auth.ctx.profile.role === "doctor" && plan.created_by !== profile?.id) return NextResponse.json({ error: "Acesso negado" }, { status: 403 });

    if (action === "delete") {
      const { error } = await admin.from("workout_plans").delete().eq("id", plan_id);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true });
    }

    if (action === "archive") {
      const { error } = await admin.from("workout_plans").update({ title: `[Arquivado] ${plan.title}` }).eq("id", plan_id);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true });
    }

    if (action === "duplicate") {
      const { data: exercises } = await admin.from("workout_plan_exercises").select("name, sets, reps, rest_seconds, notes").eq("plan_id", plan_id);
      const { data: newPlan, error: planError } = await admin.from("workout_plans").insert({
        patient_id: plan.patient_id, created_by: plan.created_by,
        title: title?.trim() || `${plan.title} (cópia)`,
        description: plan.description, day_of_week: plan.day_of_week,
      }).select("id").single();

      if (planError || !newPlan) return NextResponse.json({ error: planError?.message ?? "Erro" }, { status: 500 });

      if (exercises && exercises.length > 0) {
        const rows = exercises.map((e) => ({ plan_id: newPlan.id, name: e.name, sets: e.sets, reps: e.reps, rest_seconds: e.rest_seconds, notes: e.notes }));
        const { error: exError } = await admin.from("workout_plan_exercises").insert(rows);
        if (exError) {
          await admin.from("workout_plans").delete().eq("id", newPlan.id);
          return NextResponse.json({ error: exError.message }, { status: 500 });
        }
      }
      try {
        await notifyPatientPlanChange(admin, {
          patientId: plan.patient_id,
          planId: newPlan.id,
          kind: "workout",
          changeType: "updated",
          planTitle: title?.trim() || `${plan.title} (copia)`,
          sourcePlanId: plan.id,
          actorProfileId: auth.ctx.profile.id,
        });
      } catch (err) {
        console.warn("[prescricoes/duplicate] workout notification failed", err);
      }
      return NextResponse.json({ ok: true, new_plan_id: newPlan.id });
    }

    if (action === "send_whatsapp") {
      const [{ renderWorkoutPdf, generateQrDataUrl, resolveDoctorBrand, pdfCacheGet, pdfCacheSet, pdfCacheKey }, { sendMedia }] = await Promise.all([
        import('@/lib/pdf'),
        import('@/lib/whatsapp/evolution'),
      ]);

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
      const phone = patientProf?.phone;
      const patientName = patientProf?.name ?? 'paciente';
      if (!phone) return NextResponse.json({ error: 'Paciente sem telefone cadastrado.' }, { status: 412 });

      const creatorProf = creatorRes.data;
      const doctorRow = Array.isArray(creatorProf?.doctors) ? creatorProf?.doctors[0] : creatorProf?.doctors;
      const doctorSettings = Array.isArray(doctorRow?.doctor_settings) ? doctorRow?.doctor_settings[0] : doctorRow?.doctor_settings;
      const specialty = doctorRow?.specialty ?? 'personal_trainer';
      const credentialLabel = specialty === 'personal_trainer' ? 'Personal Trainer' : 'Profissional de Saúde';

      const brand = resolveDoctorBrand(doctorSettings ?? null, doctorRow ?? null);

      const cacheKey = pdfCacheKey('workout', plan_id, (plan as { updated_at?: string }).updated_at ?? null);
      let pdfBuffer = pdfCacheGet(cacheKey);

      if (!pdfBuffer) {
        const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://apexy.app').trim().replace(/\/+$/, '');
        const doctorPublicUrl = brand.publicSlug ? `${siteUrl}/d/${brand.publicSlug}` : null;
        const [doctorQr, apexyQr] = await Promise.all([
          doctorPublicUrl ? generateQrDataUrl(doctorPublicUrl) : Promise.resolve(null),
          generateQrDataUrl(`${siteUrl}?utm_source=pdf&utm_medium=prescription&utm_campaign=${plan_id}`),
        ]);

        pdfBuffer = await renderWorkoutPdf({
          plan: { title: plan.title, description: plan.description, day_of_week: plan.day_of_week },
          exercises: (exercisesRes.data ?? []).map((e) => ({
            name: e.name, sets: e.sets ?? 0, reps: e.reps ?? '',
            rest_seconds: e.rest_seconds, notes: e.notes,
          })),
          patient: { name: patientName },
          doctor: {
            name: creatorProf?.name ?? 'Personal',
            credential: credentialLabel,
            bio: doctorSettings?.bio ?? null,
            phone: creatorProf?.phone ?? null,
            instagram: doctorSettings?.instagram_handle ?? null,
            city: doctorRow?.public_city ?? null,
            consultMode: doctorRow?.public_consultation_mode ?? null,
            publicSlug: brand.publicSlug,
          },
          brand,
          qrCodes: { doctorPublicUrl, doctorQrDataUrl: doctorQr, apexyQrDataUrl: apexyQr },
          emittedAt: new Date(),
        });

        pdfCacheSet(cacheKey, pdfBuffer);
      }

      const firstName = patientName.split(' ')[0];
      const caption = `Olá, ${firstName}! Seu plano de treino está em anexo. Bons treinos!`;
      const safeFilename = `Plano_Treino_${patientName.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.pdf`;

      try {
        await sendMedia({
          phone,
          mediaBase64: pdfBuffer.toString('base64'),
          mimetype: 'application/pdf',
          filename: safeFilename,
          caption,
          mediatype: 'document',
        });
      } catch (err) {
        return NextResponse.json({ error: `Falha WhatsApp: ${String(err)}` }, { status: 502 });
      }

      return NextResponse.json({ ok: true, sent_to: phone });
    }
  }

  return NextResponse.json({ error: "action inválida" }, { status: 400 });
}
