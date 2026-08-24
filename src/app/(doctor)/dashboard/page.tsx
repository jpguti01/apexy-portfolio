import { createAdminClient, createClient } from "@/lib/supabase/server";
import { getTranslations } from "next-intl/server";
import { requirePortal } from "@/lib/auth/require";
import { PlannerBoard } from "@/components/doctor/planner-board";
import { DashboardTodayAgenda } from "@/components/doctor/dashboard/today-agenda-card";
import { DashboardAlerts } from "@/components/doctor/dashboard/alerts-card";
import { DashboardQuickActions } from "@/components/doctor/dashboard/quick-actions-card";
import { getMarketplaceDashboardStats } from "@/lib/doctor/dashboard-stats";
import { computeLevel, type CompletenessInput, type ComputeLevelResult } from "@/lib/rewards/completion-criteria";
import { DashboardClient, type StatCardData } from "@/components/doctor/dashboard/dashboard-client";
import { CompletenessBanner } from "@/components/doctor/dashboard/completeness-banner";
import { FirstStepsCard } from "@/components/doctor/dashboard/first-steps-card";
import { BirthdayCard } from "@/components/doctor/dashboard/birthday-card";
import { computeAttentionItems, computeWeeklyAdherence, type DashboardData } from "@/lib/doctor/dashboard-alerts";
import { getUpcomingBirthdays } from "@/lib/doctor/birthdays";
import { TierUpgradeMount } from "@/components/trust/tier-upgrade-mount";
import type { Tier } from "@/lib/trust/types";

export default async function DoctorDashboardPage() {
  const { profile } = await requirePortal("doctor");
  const t = await getTranslations("doctor.dashboard");
  const supabase = await createClient();

  const { data: doctor } = await supabase
    .from("doctors")
    .select("id, trust_tier, trust_tier_calculated_at, trust_tier_celebration_shown_at" as "id")
    .eq("profile_id", profile.id)
    .maybeSingle();
  const doctorId = doctor?.id ?? "";
  const doctorAny = doctor as ({
    id: string;
    trust_tier: Tier | null;
    trust_tier_calculated_at: string | null;
    trust_tier_celebration_shown_at: string | null;
  } | null);

  const now = new Date();
  const today = now.toISOString().split("T")[0];
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const lastMonthStartIso = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString();
  const sevenDaysAgoIso = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const in7Days = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
  const staleCheckinThreshold = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];

  const [
    myPatientsRes,
    todaySlotsRes,
    _plansRes,
    _workoutsRes,
    plansExpiringRes,
    eventsRes,
    paymentsMonthRes,
    recentCheckinsRes,
    newPatientsRes,
    lastMonthPaymentsRes,
  ] = await Promise.all([
    supabase.from("patients").select(`id, goal, birth_date, subscription_tier, profiles!patients_profile_id_fkey (name, avatar_url, phone)`).eq("assigned_doctor_id", doctorId),
    supabase.from("appointments")
      .select(`id, status, type, notes, available_slots!inner (date, time, duration_min), patients!inner ( id, profiles!inner (name, phone) )`)
      .eq("doctor_id", doctorId).eq("available_slots.date", today),
    supabase.from("nutrition_plans").select("id", { count: "exact", head: true }).eq("doctor_id", doctorId),
    supabase.from("workout_plans").select("id", { count: "exact", head: true }).eq("created_by", profile.id),
    supabase.from("nutrition_plans")
      .select(`id, title, valid_until, patient_id, patients!inner ( profiles!inner (name) )`)
      .eq("doctor_id", doctorId).not("valid_until", "is", null).gte("valid_until", today).lte("valid_until", in7Days)
      .order("valid_until", { ascending: true }),
    supabase.from("planner_events")
      .select("id, title, description, event_date, event_time, event_type, priority, status, patient_id")
      .eq("doctor_id", doctorId).gte("event_date", today).lte("event_date", in7Days)
      .order("event_date", { ascending: true }).order("event_time", { ascending: true }),
    supabase.from("payments")
      .select(`id, amount, status, paid_at, created_at, appointments!inner ( doctor_id )`)
      .eq("appointments.doctor_id", doctorId).gte("created_at", monthStart),
    supabase.from("daily_checkins").select("patient_id, date").order("date", { ascending: false }).limit(200),
    supabase.from("patients").select("id", { count: "exact", head: true })
      .eq("assigned_doctor_id", doctorId).gte("created_at", sevenDaysAgoIso),
    supabase.from("payments")
      .select(`amount, status, appointments!inner ( doctor_id )`)
      .eq("appointments.doctor_id", doctorId).gte("created_at", lastMonthStartIso).lt("created_at", monthStart),
  ]);

  // Existe ao menos um slot configurado? (qualquer data, pra empty-state)
  const slotCountRes = doctorId
    ? await supabase.from("available_slots").select("id", { count: "exact", head: true }).eq("doctor_id", doctorId).limit(1)
    : { count: 0 };
  const hasSlots = (slotCountRes.count ?? 0) > 0;

  const myPatients = myPatientsRes.data ?? [];
  type PatientProfileValue = { name: string; phone?: string | null; avatar_url?: string | null };

  const todayAppts = (todaySlotsRes.data ?? []).map((a) => {
    const slot = Array.isArray(a.available_slots) ? a.available_slots[0] : a.available_slots;
    const patient = Array.isArray(a.patients) ? a.patients[0] : a.patients;
    const pprofile = patient ? (Array.isArray(patient.profiles) ? patient.profiles[0] : patient.profiles) : null;
    return {
      id: a.id, status: a.status, type: a.type, notes: a.notes,
      date: slot?.date ?? today, time: (slot?.time ?? "").slice(0, 5),
      durationMin: slot?.duration_min ?? 50,
      patientId: patient?.id ?? "",
      patientName: pprofile?.name ?? t("fallback.patient"), patientPhone: pprofile?.phone ?? null,
    };
  });

  todayAppts.sort((a, b) => a.time.localeCompare(b.time));

  const payments = paymentsMonthRes.data ?? [];
  const revenuePaid = payments.filter((p) => p.status === "paid").reduce((sum, p) => sum + Number(p.amount ?? 0), 0);
  const revenuePending = payments.filter((p) => p.status === "pending").reduce((sum, p) => sum + Number(p.amount ?? 0), 0);

  const lastMonthRevenue = (lastMonthPaymentsRes.data ?? [])
    .filter((p) => p.status === "paid")
    .reduce((sum, p) => sum + Number(p.amount ?? 0), 0);

  const latestCheckinByPatient = new Map<string, string>();
  for (const c of recentCheckinsRes.data ?? []) {
    if (!latestCheckinByPatient.has(c.patient_id)) latestCheckinByPatient.set(c.patient_id, c.date);
  }
  const stalePatients = myPatients
    .map((p) => {
      const prof = Array.isArray(p.profiles) ? (p.profiles as PatientProfileValue[])[0] : (p.profiles as PatientProfileValue | null);
      return {
        id: p.id,
        name: prof?.name ?? t("fallback.patient"),
        phone: prof?.phone ?? null,
        lastCheckin: latestCheckinByPatient.get(p.id),
      };
    })
    .filter((p) => !p.lastCheckin || p.lastCheckin < staleCheckinThreshold)
    .slice(0, 5);

  const plansExpiring = (plansExpiringRes.data ?? []).map((p) => {
    const patient = Array.isArray(p.patients) ? p.patients[0] : p.patients;
    const pprofile = patient ? (Array.isArray(patient.profiles) ? patient.profiles[0] : patient.profiles) : null;
    return { id: p.id, title: p.title, validUntil: p.valid_until as string, patientId: p.patient_id as string, patientName: (pprofile as { name: string } | null)?.name ?? t("fallback.patient") };
  });

  // Marketplace stats (Fase 2): só busca se tiver doctor row.
  let marketplaceStats: Awaited<ReturnType<typeof getMarketplaceDashboardStats>> | null = null;
  let completenessResult: ComputeLevelResult | null = null;
  if (doctorId) {
    const admin = createAdminClient();
    const { data: settings } = await admin.from("doctor_settings").select("*").eq("doctor_id", doctorId).maybeSingle();
    const { data: doctorMkt } = await admin.from("doctors")
      .select("public_slug, is_listed_in_marketplace, payout_pix_key").eq("id", doctorId).maybeSingle();
    const { count: tagCount } = await admin.from("doctor_tags").select("tag_id", { count: "exact", head: true }).eq("doctor_id", doctorId);
    const completenessInput: CompletenessInput = {
      photo_url: settings?.photo_url ?? null,
      cover_image_url: settings?.cover_image_url ?? null,
      bio: settings?.bio ?? null,
      formation: settings?.formation ?? null,
      tagline: settings?.tagline ?? null,
      years_experience: settings?.years_experience ?? null,
      tag_count: tagCount ?? 0,
      public_slug: doctorMkt?.public_slug ?? null,
      is_listed_in_marketplace: doctorMkt?.is_listed_in_marketplace ?? false,
      price_primeira_consulta: settings?.price_primeira_consulta ?? null,
      payout_pix_key: doctorMkt?.payout_pix_key ?? null,
      instagram_handle: settings?.instagram_handle ?? null,
      review_count: 0,
      public_bookings: 0,
    };
    marketplaceStats = await getMarketplaceDashboardStats(admin, doctorId, completenessInput);
    completenessResult = computeLevel(completenessInput);
  }

  // Agregação NPS pra stat card "NPS médio".
  let avgRating = 0;
  let reviewCount = 0;
  if (doctorId) {
    const admin2 = createAdminClient();
    const { data: ratingsRows } = await admin2
      .from("doctor_reviews")
      .select("stars")
      .eq("doctor_id", doctorId);
    reviewCount = ratingsRows?.length ?? 0;
    avgRating = reviewCount > 0
      ? (ratingsRows ?? []).reduce((s, r) => s + Number(r.stars ?? 0), 0) / reviewCount
      : 0;
  }

  // Próxima consulta confirmada do dia (a partir de agora).
  const nowHHMM = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const upcomingTodayConfirmed = todayAppts
    .filter((a) => a.status === "confirmed" && a.time >= nowHHMM)
    .sort((a, b) => a.time.localeCompare(b.time));
  const nextApptRaw = upcomingTodayConfirmed[0] ?? null;

  const patientGoalById = new Map<string, string | null>();
  const patientAvatarById = new Map<string, string | null>();
  for (const p of myPatients) {
    patientGoalById.set(p.id, p.goal);
    const prof = Array.isArray(p.profiles) ? p.profiles[0] : p.profiles;
    patientAvatarById.set(p.id, (prof as { avatar_url?: string | null } | null)?.avatar_url ?? null);
  }

  const nextAppointmentForClient = nextApptRaw ? {
    id: nextApptRaw.id,
    patientId: nextApptRaw.patientId,
    patientName: nextApptRaw.patientName,
    patientAvatarUrl: patientAvatarById.get(nextApptRaw.patientId) ?? null,
    type: nextApptRaw.type,
    status: nextApptRaw.status,
    time: nextApptRaw.time,
    durationMin: nextApptRaw.durationMin,
    patientGoal: patientGoalById.get(nextApptRaw.patientId) ?? null,
  } : null;

  // Attention items + weekly adherence (helpers compartilhados).
  const dashboardData: DashboardData = {
    myPatients: myPatients.map((p) => {
      const prof = Array.isArray(p.profiles) ? p.profiles[0] : p.profiles;
      return {
        id: p.id,
        goal: p.goal,
        profiles: { name: prof ? (prof as { name: string }).name : t("fallback.patient") },
      };
    }),
    recentCheckins: recentCheckinsRes.data ?? [],
    plansExpiring: plansExpiring.map((p) => ({ patient_id: p.patientId, valid_until: p.validUntil })),
  };
  const attentionItems = computeAttentionItems(dashboardData, today);
  const weeklyAdherencePct = computeWeeklyAdherence(dashboardData, today);

  const birthdayBuckets = getUpcomingBirthdays(
    myPatients.map((p) => {
      const prof = Array.isArray(p.profiles) ? p.profiles[0] : p.profiles;
      return {
        id: p.id,
        name: (prof as { name: string } | null)?.name ?? t("fallback.patient"),
        birthDate: (p as { birth_date: string | null }).birth_date ?? null,
      };
    }),
    now,
    14,
  );

  // Hints calculados pros stat cards.
  const newPatientsCount = newPatientsRes.count ?? 0;
  const hintPatientsThisWeek = newPatientsCount > 0
    ? t("stats.hints.new_patients_week", { count: newPatientsCount })
    : t("stats.hints.linked_to_you");

  const revenueDeltaPct = lastMonthRevenue > 0
    ? Math.round(((revenuePaid - lastMonthRevenue) / lastMonthRevenue) * 100)
    : null;
  const hintRevenue = revenueDeltaPct === null
    ? (revenuePending > 0
      ? t("stats.hints.pending_revenue", { amount: revenuePending.toFixed(0) })
      : t("stats.hints.no_previous_comparison"))
    : t("stats.hints.revenue_delta", {
      value: `${revenueDeltaPct >= 0 ? "+" : ""}${revenueDeltaPct}`,
    });

  const views7d = marketplaceStats?.views7d ?? 0;
  const views30d = marketplaceStats?.views30d ?? 0;
  const activePatientAvatars = myPatients.slice(0, 7).map((p) => {
    const prof = Array.isArray(p.profiles) ? p.profiles[0] : p.profiles;
    const profileData = prof as ({ name?: string | null; avatar_url?: string | null } | null);
    return {
      name: profileData?.name ?? t("fallback.patient"),
      avatarUrl: profileData?.avatar_url ?? null,
    };
  });

  const stats: StatCardData[] = [
    {
      label: t("stats.active_patients"), value: myPatients.length, hint: hintPatientsThisWeek,
      rgb: "var(--color-primary-rgb)", href: "/pacientes", visual: "patients", pulse: true, patientAvatars: activePatientAvatars,
    },
    {
      label: t("stats.month_revenue"), value: revenuePaid, prefix: "R$ ", hint: hintRevenue,
      rgb: "245 135 74", href: "/ganhos", visual: "revenue", sparkline: [8, 11, 9, 15, 13, 18, 16, 21],
    },
    {
      label: t("stats.average_nps"), value: reviewCount > 0 ? Number(avgRating.toFixed(1)) : "-",
      suffix: reviewCount > 0 ? "/5" : "",
      hint: reviewCount > 0 ? t("stats.hints.reviews", { count: reviewCount }) : t("stats.hints.no_reviews"),
      rgb: "212 175 95", href: "/marketplace", visual: "nps",
    },
    {
      label: t("stats.marketplace_views"), value: views30d,
      hint: views7d > 0 ? t("stats.hints.views_last_7d", { count: views7d }) : "publique conteúdo para ativar",
      rgb: "168 85 247", href: "/marketplace", visual: "views",
    },
  ];

  if (views30d === 0) {
    stats[3] = {
      label: "Retornos próximos",
      value: plansExpiring.length,
      hint: plansExpiring.length > 0 ? "planos vencendo em 7d" : "sem urgência de renovação",
      rgb: "168 85 247",
      href: "/agenda",
      visual: "returns",
    };
  }

  return (
    <DashboardClient
      doctorName={profile.name}
      consultasHoje={todayAppts.length}
      attentionItems={attentionItems}
      weeklyAdherencePct={weeklyAdherencePct}
      nextAppointment={nextAppointmentForClient}
      stats={stats}
      legacy={
        <>
          {doctorAny && (
            <TierUpgradeMount
              tier={(doctorAny.trust_tier ?? 'unranked') as Tier}
              calculatedAt={doctorAny.trust_tier_calculated_at}
              celebrationShownAt={doctorAny.trust_tier_celebration_shown_at}
            />
          )}
          <FirstStepsCard
            hasProfileComplete={
              !!completenessResult &&
              completenessResult.byLevel.bronze.passed === completenessResult.byLevel.bronze.total
            }
            hasSlots={hasSlots}
            hasPatients={myPatients.length > 0}
          />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <DashboardTodayAgenda appointments={todayAppts} attentionCount={attentionItems.length} />
              <BirthdayCard today={birthdayBuckets.today} upcoming={birthdayBuckets.upcoming} />
              <DashboardAlerts stalePatients={stalePatients} plansExpiring={plansExpiring} />
            </div>
            <div className="space-y-6">
              {completenessResult && <CompletenessBanner result={completenessResult} />}
              <DashboardQuickActions />
              <section>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-semibold text-text-primary">{t("planner.title")}</h2>
                  <span className="text-[10px] text-text-muted uppercase tracking-wider">{t("planner.event_count", { count: eventsRes.data?.length ?? 0 })}</span>
                </div>
                <PlannerBoard doctorId={doctorId} initialEvents={eventsRes.data ?? []} />
              </section>
            </div>
          </div>
        </>
      }
    />
  );
}
