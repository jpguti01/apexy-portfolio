import { NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { untyped, type UntypedSupabase } from "@/lib/supabase/untyped";

/**
 * LGPD art. 18, V — direito à portabilidade. Retorna JSON estruturado com
 * todos os dados do titular.
 *
 * Rate limit: 1 export por usuário a cada 24h (mitiga DoS via /api/me/export).
 * Implementado via tabela me_export_log (admin client para ignorar RLS).
 */
const EXPORT_WINDOW_HOURS = 24;

async function exportRows(
  db: UntypedSupabase,
  table: string,
  column: string,
  value: string | null,
  select = "*",
): Promise<unknown[]> {
  if (!value) return [];
  const { data, error } = await db.from(table).select(select).eq(column, value);
  if (error) throw new Error(`export_${table}_failed:${error.code ?? error.message}`);
  return data ?? [];
}

async function signedStorageManifest(
  admin: ReturnType<typeof createAdminClient>,
  bucket: string,
  paths: Array<string | null | undefined>,
) {
  return Promise.all([...new Set(paths.filter((path): path is string => Boolean(path)))].map(async (path) => {
    const { data, error } = await admin.storage.from(bucket).createSignedUrl(path, 3600);
    return {
      bucket,
      path,
      download_url: data?.signedUrl ?? null,
      expires_in_seconds: data?.signedUrl ? 3600 : null,
      error: error?.message ?? null,
    };
  }));
}

export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  // Rate limit: 1 export / 24h. Admin client porque me_export_log tem RLS bloqueado.
  const admin = createAdminClient();
  const adminDb = untyped(admin);
  const since = new Date(Date.now() - EXPORT_WINDOW_HOURS * 3600_000).toISOString();
  const { count } = await admin
    .from("me_export_log")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .gte("created_at", since);

  if ((count ?? 0) > 0) {
    return NextResponse.json(
      {
        error: "Você já exportou seus dados nas últimas 24h. Tente novamente amanhã.",
        code: "rate_limited",
      },
      { status: 429 },
    );
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, name, phone, role, avatar_url, cpf, created_at, locale, city, state, bio")
    .eq("user_id", user.id)
    .single();

  if (!profile) return NextResponse.json({ error: "no_profile" }, { status: 404 });

  const { data: patient } = await supabase
    .from("patients")
    .select("*")
    .eq("profile_id", profile.id)
    .maybeSingle();

  const { data: doctor } = await supabase
    .from("doctors")
    .select("*")
    .eq("profile_id", profile.id)
    .maybeSingle();

  const patientId = patient?.id ?? null;
  const doctorId = doctor?.id ?? null;

  const [
    appointments,
    payments,
    bodyComps,
    nutritionPlans,
    workoutPlans,
    checkins,
    chatHistories,
    foodLogs,
    achievements,
  ] = await Promise.all([
    patientId
      ? supabase.from("appointments").select("*").eq("patient_id", patientId)
      : Promise.resolve({ data: [] }),
    patientId
      ? supabase
          .from("payments")
          .select("*, appointments!inner(patient_id)")
          .eq("appointments.patient_id", patientId)
      : Promise.resolve({ data: [] }),
    patientId
      ? supabase.from("body_compositions").select("*").eq("patient_id", patientId)
      : Promise.resolve({ data: [] }),
    patientId
      ? supabase
          .from("nutrition_plans")
          .select("*, nutrition_plan_meals(*)")
          .eq("patient_id", patientId)
      : Promise.resolve({ data: [] }),
    patientId
      ? supabase
          .from("workout_plans")
          .select("*, workout_plan_exercises(*)")
          .eq("patient_id", patientId)
      : Promise.resolve({ data: [] }),
    patientId
      ? supabase.from("daily_checkins").select("*").eq("patient_id", patientId)
      : Promise.resolve({ data: [] }),
    patientId
      ? supabase.from("chat_histories").select("*").eq("patient_id", patientId)
      : Promise.resolve({ data: [] }),
    patientId
      ? supabase.from("food_logs").select("*, food_log_items(*)").eq("patient_id", patientId)
      : Promise.resolve({ data: [] }),
    patientId
      ? supabase.from("user_achievements").select("*").eq("patient_id", patientId)
      : Promise.resolve({ data: [] }),
  ]);

  let additionalPatientData: Record<string, unknown[]>;
  let accountData: Record<string, unknown[]>;
  let additionalDoctorData: Record<string, unknown[]>;
  try {
    const [
      consentRecords, pushSubscriptions, pushDispatches,
      anamneses, progressPhotos, foodLogUsage, patientMemory, apexPatientMemory,
      apexMemoryConflicts, tokenTransactions, patientRewards, starterPlanActivations,
      subscriptionEvents, patientSubscriptions, specialistAssignments,
      hormoneCareProfiles, hormoneTherapies, hormoneCheckins,
      doctorLeads, doctorSubscriptions, doctorAgents, agentRuns, agentApprovals,
      tutorials, apiTokens, webhookSubscriptions,
    ] = await Promise.all([
      exportRows(adminDb, "consent_records", "user_id", user.id),
      exportRows(adminDb, "push_subscriptions", "user_id", user.id),
      exportRows(adminDb, "push_dispatches", "user_id", user.id),
      exportRows(adminDb, "anamneses", "patient_id", patientId),
      exportRows(adminDb, "progress_photos", "patient_id", patientId),
      exportRows(adminDb, "food_log_daily_usage", "patient_id", patientId),
      exportRows(adminDb, "patient_memory", "patient_id", patientId),
      exportRows(adminDb, "apex_patient_memory", "patient_id", patientId),
      exportRows(adminDb, "apex_memory_conflicts", "patient_id", patientId),
      exportRows(adminDb, "token_transactions", "patient_id", patientId),
      exportRows(adminDb, "patient_rewards", "patient_id", patientId),
      exportRows(adminDb, "starter_plan_activations", "patient_id", patientId),
      exportRows(adminDb, "subscription_events", "patient_id", patientId),
      exportRows(adminDb, "patient_subscriptions", "patient_id", patientId),
      exportRows(adminDb, "specialist_assignments", "patient_id", patientId),
      exportRows(adminDb, "hormone_care_profiles", "patient_id", patientId),
      exportRows(adminDb, "hormone_therapies", "patient_id", patientId),
      exportRows(adminDb, "hormone_checkins", "patient_id", patientId),
      exportRows(adminDb, "doctor_leads", "doctor_id", doctorId),
      exportRows(adminDb, "doctor_subscriptions", "doctor_id", doctorId),
      exportRows(adminDb, "doctor_agents", "doctor_id", doctorId),
      exportRows(adminDb, "agent_runs", "doctor_id", doctorId),
      exportRows(adminDb, "agent_approvals", "doctor_id", doctorId),
      exportRows(adminDb, "tutorials", "doctor_id", doctorId, "*, tutorial_chapters(*)"),
      exportRows(adminDb, "api_tokens", "doctor_id", doctorId, "id,name,prefix,scopes,last_used_at,created_at,revoked_at"),
      exportRows(adminDb, "webhook_subscriptions", "doctor_id", doctorId, "id,url,events,active,last_delivery_at,last_delivery_status,created_at"),
    ]);

    accountData = { consent_records: consentRecords, push_subscriptions: pushSubscriptions, push_dispatches: pushDispatches };
    additionalPatientData = {
      anamneses, progress_photos: progressPhotos, food_log_daily_usage: foodLogUsage,
      patient_memory: patientMemory, apex_patient_memory: apexPatientMemory,
      apex_memory_conflicts: apexMemoryConflicts, token_transactions: tokenTransactions,
      patient_rewards: patientRewards, starter_plan_activations: starterPlanActivations,
      subscription_events: subscriptionEvents, patient_subscriptions: patientSubscriptions,
      specialist_assignments: specialistAssignments, hormone_care_profiles: hormoneCareProfiles,
      hormone_therapies: hormoneTherapies, hormone_checkins: hormoneCheckins,
    };
    additionalDoctorData = {
      doctor_leads: doctorLeads, doctor_subscriptions: doctorSubscriptions,
      doctor_agents: doctorAgents, agent_runs: agentRuns, agent_approvals: agentApprovals,
      tutorials, api_tokens: apiTokens, webhook_subscriptions: webhookSubscriptions,
    };
  } catch (error) {
    console.error("[me/export] additional data collection failed", error);
    return NextResponse.json({ error: "export_collection_failed" }, { status: 500 });
  }

  const progressPhotoPaths = (additionalPatientData.progress_photos as Array<{ image_url?: string }>).map((row) => row.image_url);
  const foodPhotoPaths = (foodLogs.data ?? []).map((row) => row.photo_path);
  const storageManifest = patientId ? [
    ...await signedStorageManifest(admin, "body-photos", progressPhotoPaths),
    ...await signedStorageManifest(admin, "meal-photos", foodPhotoPaths),
  ] : [];

  const [
    doctorSettings,
    doctorTags,
    doctorPortfolio,
    doctorReviews,
    doctorFaqs,
    doctorBlogPosts,
    doctorRewards,
    doctorRewardsEarnings,
    doctorRewardsRedemptions,
    doctorSubscriptionEvents,
    appointmentsAsDoctor,
    paymentsAsDoctor,
  ] = await Promise.all([
    doctorId
      ? supabase.from("doctor_settings").select("*").eq("doctor_id", doctorId)
      : Promise.resolve({ data: [] }),
    doctorId
      ? supabase.from("doctor_tags").select("*").eq("doctor_id", doctorId)
      : Promise.resolve({ data: [] }),
    doctorId
      ? supabase.from("doctor_portfolio").select("*").eq("doctor_id", doctorId)
      : Promise.resolve({ data: [] }),
    doctorId
      ? supabase.from("doctor_reviews").select("*").eq("doctor_id", doctorId)
      : Promise.resolve({ data: [] }),
    doctorId
      ? supabase.from("doctor_faqs").select("*").eq("doctor_id", doctorId)
      : Promise.resolve({ data: [] }),
    doctorId
      ? supabase.from("doctor_blog_posts").select("*").eq("doctor_id", doctorId)
      : Promise.resolve({ data: [] }),
    doctorId
      ? supabase.from("doctor_rewards").select("*").eq("doctor_id", doctorId)
      : Promise.resolve({ data: [] }),
    doctorId
      ? supabase.from("doctor_rewards_earnings").select("*").eq("doctor_id", doctorId)
      : Promise.resolve({ data: [] }),
    doctorId
      ? supabase.from("doctor_rewards_redemptions").select("*").eq("doctor_id", doctorId)
      : Promise.resolve({ data: [] }),
    doctorId
      ? supabase.from("doctor_subscription_events").select("*").eq("doctor_id", doctorId)
      : Promise.resolve({ data: [] }),
    doctorId
      ? supabase.from("appointments").select("*").eq("doctor_id", doctorId)
      : Promise.resolve({ data: [] }),
    doctorId
      ? supabase
          .from("payments")
          .select("*, appointments!inner(doctor_id)")
          .eq("appointments.doctor_id", doctorId)
      : Promise.resolve({ data: [] }),
  ]);

  const exportPayload = {
    _meta: {
      generated_at: new Date().toISOString(),
      schema_version: "1.2",
      lgpd_basis: "Art. 18, V — direito à portabilidade",
      readme:
        "Este arquivo contém todos os dados pessoais associados à sua conta na Apexy. " +
        "Use o que precisar; em caso de dúvida, contate o DPO em privacidade@apexy.app.",
    },
    user: {
      id: user.id,
      email: user.email,
      created_at: user.created_at,
    },
    profile,
    patient,
    doctor,
    ...accountData,
    // Dados como paciente
    appointments: appointments.data ?? [],
    payments: payments.data ?? [],
    body_compositions: bodyComps.data ?? [],
    nutrition_plans: nutritionPlans.data ?? [],
    workout_plans: workoutPlans.data ?? [],
    daily_checkins: checkins.data ?? [],
    chat_histories: chatHistories.data ?? [],
    food_logs: foodLogs.data ?? [],
    achievements: achievements.data ?? [],
    ...additionalPatientData,
    // Dados como profissional
    doctor_settings: doctorSettings.data ?? [],
    doctor_tags: doctorTags.data ?? [],
    doctor_portfolio: doctorPortfolio.data ?? [],
    doctor_reviews_received: doctorReviews.data ?? [],
    doctor_faqs: doctorFaqs.data ?? [],
    doctor_blog_posts: doctorBlogPosts.data ?? [],
    doctor_rewards: doctorRewards.data ?? [],
    doctor_rewards_earnings: doctorRewardsEarnings.data ?? [],
    doctor_rewards_redemptions: doctorRewardsRedemptions.data ?? [],
    doctor_subscription_events: doctorSubscriptionEvents.data ?? [],
    appointments_as_doctor: appointmentsAsDoctor.data ?? [],
    payments_as_doctor: paymentsAsDoctor.data ?? [],
    ...additionalDoctorData,
    storage_manifest: storageManifest,
  };

  const filename = `apexy-export-${user.id}-${new Date().toISOString().split("T")[0]}.json`;

  // Só consome a janela de rate limit depois que a coleta terminou. Uma falha
  // parcial não pode impedir o titular de tentar novamente.
  await admin.from("me_export_log").insert({ user_id: user.id });

  return new NextResponse(JSON.stringify(exportPayload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
