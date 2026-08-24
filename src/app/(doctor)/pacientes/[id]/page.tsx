import { createClient } from "@/lib/supabase/server";
import { requirePortal } from "@/lib/auth/require";
import { untyped } from "@/lib/supabase/untyped";
import { notFound } from "next/navigation";
import { PatientProfileShell } from "@/components/doctor/patient-profile-shell";
import type {
  MedicalAuditSummary,
  MedicalDocumentSummary,
  MedicalEncounterSummary,
} from "@/components/doctor/sections/medical-record-section";
import type { PatientTimelineEvent } from "@/components/doctor/sections/patient-timeline-section";
import { CockpitSidebar } from "@/components/doctor/patient-cockpit/cockpit-sidebar";
import { DraftBanner } from "../_components/draft-banner";
import { DeleteDraftButton } from "../_components/delete-draft-button";
import { score30d, streakFromCheckins, type CheckinRow } from "@/lib/adesao/score";
import {
  unionUpcoming,
  type AppointmentLite,
  type LabExamLite,
  type MilestoneLite,
  type Checkpoint,
} from "@/lib/cockpit/checkpoints";
import { aggregatePlanMacros, type MacroTotals } from "@/lib/cockpit/macros";
import { isBirthdayToday } from "@/lib/doctor/birthdays";
import { Cake } from "lucide-react";

interface Props { params: Promise<{ id: string }> }

type MedicalEncounterRow = {
  id: string;
  status: string;
  signed_at: string | null;
  signature_hash: string | null;
  signature_version: string | null;
  metadata: unknown;
};

type MedicalDocumentRow = {
  id: string;
  title: string;
  kind: string;
  source: string | null;
  file_url: string | null;
  storage_path: string | null;
  mime_type: string | null;
  created_at: string;
  encounter_id: string | null;
};

type MedicalAuditRow = {
  id: string;
  event_type: string;
  payload: unknown;
  created_at: string;
  encounter_id: string | null;
  actor_profile_id: string | null;
};

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

function eventDate(value: string | null | undefined): string | null {
  if (!value) return null;
  if (value.includes("T")) return value;
  return `${value}T12:00:00.000Z`;
}

function mealLabel(value: string | null | undefined): string {
  const labels: Record<string, string> = {
    cafe_da_manha: "Café da manhã",
    pre_treino: "Pré-treino",
    pos_treino: "Pós-treino",
    almoco: "Almoço",
    jantar: "Jantar",
    ceia: "Ceia",
    lanche: "Lanche",
  };
  return value ? labels[value] ?? value.replaceAll("_", " ") : "Refeição";
}

function paymentStatusLabel(value: string | null | undefined): string {
  if (value === "paid") return "Pago";
  if (value === "pending") return "Pendente";
  if (value === "overdue") return "Em atraso";
  if (value === "cancelled") return "Cancelado";
  return value ?? "Status";
}

export default async function PatientProfilePage({ params }: Props) {
  const { id } = await params;
  const [{ profile: doctorProfile }, supabase] = await Promise.all([requirePortal("doctor"), createClient()]);

  const { data: currentDoctor } = await supabase.from("doctors").select("id").eq("profile_id", doctorProfile.id).single();
  const doctorId = currentDoctor?.id ?? "";
  const medicalDb = untyped(supabase);
  const todayStr = new Date().toISOString().split("T")[0];

  const last7Iso = addDays(todayStr, -7);

  const [
    patientRes, checkinsRes, bodyCompsRes, appointmentsRes, anamneseRes,
    energyRes, consultationsRes, guidelinesRes, supplementsRes, examsRes, photosRes, plansRes, nextApptRes,
    milestonesRes, upcomingExamsRes, planMealsRes,
    inviteRes, doctorMetaRes,
    workoutPlansRes, workoutCompletionsRes,
    paymentsRes,
    foodLogsRes,
    medicalEncountersRes,
    medicalDocumentsRes,
    medicalAuditRes,
  ] = await Promise.all([
    supabase.from("patients")
      .select(`
        id, goal, observations, birth_date, subscription_tier,
        sex, height_cm, dietary_restrictions, activity_level,
        contraindications,
        junction_user_id, created_at,
        profiles!patients_profile_id_fkey (name, phone, avatar_url, claim_status)
      `)
      .eq("id", id).single(),
    supabase.from("daily_checkins").select("date, weight_kg, sleep_hours, trained, mood, source").eq("patient_id", id).order("date", { ascending: false }).limit(95),
    supabase.from("body_compositions").select("*").eq("patient_id", id).order("recorded_at", { ascending: false }).limit(20),
    supabase.from("appointments").select("id, type, status, created_at").eq("patient_id", id).order("created_at", { ascending: false }).limit(10),
    supabase.from("anamneses").select("*").eq("patient_id", id).order("recorded_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("energy_calculations").select("*").eq("patient_id", id).order("calculated_at", { ascending: false }).limit(5),
    supabase.from("consultations").select("*").eq("patient_id", id).order("consultation_date", { ascending: false }),
    supabase.from("guidelines").select("*").eq("patient_id", id).order("created_at", { ascending: false }),
    supabase.from("supplements").select("*").eq("patient_id", id).order("created_at", { ascending: false }),
    supabase.from("lab_exams").select("*").eq("patient_id", id).order("exam_date", { ascending: false }),
    supabase.from("progress_photos").select("*").eq("patient_id", id).order("taken_at", { ascending: false }),
    supabase.from("nutrition_plans").select("id, title, valid_from, valid_until").eq("patient_id", id).order("valid_from", { ascending: false }),
    supabase.from("appointments")
      .select(`id, type, status, available_slots!inner (date, time)`)
      .eq("patient_id", id).eq("doctor_id", doctorId).neq("status", "cancelled")
      .gte("available_slots.date", todayStr)
      .limit(10),
    supabase.from("patient_milestones")
      .select("id, title, kind, due_date, completed_at")
      .eq("patient_id", id)
      .gte("due_date", todayStr)
      .is("completed_at", null)
      .order("due_date", { ascending: true })
      .limit(20),
    supabase.from("lab_exams")
      .select("id, lab_name, exam_date, status")
      .eq("patient_id", id)
      .eq("status", "scheduled")
      .gte("exam_date", todayStr)
      .order("exam_date", { ascending: true })
      .limit(20),
    supabase.from("nutrition_plan_meals")
      .select(`id, meal_type, time, foods_json,
               nutrition_plans!inner (id, patient_id, valid_from, valid_until, title)`)
      .eq("nutrition_plans.patient_id", id),
    supabase.from("patient_invitations")
      .select("expires_at, consumed_at, superseded_at, created_at")
      .eq("patient_id", id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase.from("doctors")
      .select("specialty, profiles!doctors_profile_id_fkey(name)")
      .eq("profile_id", doctorProfile.id)
      .maybeSingle(),
    supabase.from("workout_plans")
      .select(`
        id, title, description, day_of_week, created_at, created_by,
        workout_plan_exercises (id, sort_order)
      `)
      .eq("patient_id", id)
      .order("created_at", { ascending: false }),
    supabase.from("workout_completions")
      .select("id, plan_id, date, duration_min, completed_at, title")
      .eq("patient_id", id)
      .gte("date", addDays(todayStr, -30))
      .order("date", { ascending: false }),
    supabase.from("payments")
      .select(`
        id, amount, status, paid_at, created_at,
        abacatepay_link, abacatepay_id,
        appointments!inner (id, type, patient_id)
      `)
      .eq("appointments.patient_id", id)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase.from("food_logs")
      .select("id, date, meal_slot, photo_path, total_kcal, total_protein_g, total_carb_g, total_fat_g, notes, confidence, source, logged_at")
      .eq("patient_id", id)
      .gte("date", last7Iso)
      .order("date", { ascending: false })
      .order("logged_at", { ascending: false })
      .limit(80),
    medicalDb.from("medical_encounters")
      .select("id, status, signed_at, signature_hash, signature_version, metadata")
      .eq("patient_id", id)
      .order("signed_at", { ascending: false })
      .limit(25),
    medicalDb.from("medical_documents")
      .select("id, title, kind, source, file_url, storage_path, mime_type, created_at, encounter_id")
      .eq("patient_id", id)
      .order("created_at", { ascending: false })
      .limit(50),
    medicalDb.from("medical_encounter_audit")
      .select("id, event_type, payload, created_at, encounter_id, actor_profile_id")
      .eq("patient_id", id)
      .order("created_at", { ascending: false })
      .limit(80),
  ]);

  if (patientRes.error || !patientRes.data) notFound();

  const patient = patientRes.data;
  const profile = Array.isArray(patient.profiles) ? patient.profiles[0] : patient.profiles;
  const checkins = checkinsRes.data ?? [];
  const bodyComps = bodyCompsRes.data ?? [];

  const age = patient.birth_date
    ? Math.floor((Date.now() - new Date(patient.birth_date).getTime()) / (1000 * 60 * 60 * 24 * 365.25))
    : null;
  const birthdayToday = isBirthdayToday(patient.birth_date ?? null, new Date());

  const latestWeight = checkins.find((c) => c.weight_kg != null)?.weight_kg ?? bodyComps.find((b) => b.weight_kg != null)?.weight_kg ?? null;
  const latestBodyComp = bodyComps[0] ?? null;

  const upcomingAppts = (nextApptRes.data ?? [])
    .map((a) => {
      const slot = Array.isArray(a.available_slots) ? a.available_slots[0] : a.available_slots;
      return slot ? { date: slot.date, time: slot.time, type: a.type } : null;
    })
    .filter((a): a is { date: string; time: string; type: string } => a !== null)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const nextAppt = upcomingAppts[0] ?? null;

  // === Cockpit derivations ===
  const checkinsTyped: CheckinRow[] = checkins as CheckinRow[];

  // Score 30d + delta + streak
  const dateMinus30 = addDays(todayStr, -30);
  const dateMinus60 = addDays(todayStr, -60);
  const dateMinus7  = addDays(todayStr, -7);

  const last30 = checkinsTyped.filter((c) => c.date >= dateMinus30);
  const prior30 = checkinsTyped.filter((c) => c.date >= dateMinus60 && c.date < dateMinus30);
  const score30dPct = Math.round(score30d(last30) * 100);
  const score30dPriorPct = Math.round(score30d(prior30) * 100);
  const score30dDelta = score30dPct - score30dPriorPct;
  const streakDays = streakFromCheckins(checkinsTyped, todayStr);

  // Peso delta 7d
  const recentWeightCheckin = checkinsTyped.find((c) => c.weight_kg !== null);
  const olderWeightCheckin = checkinsTyped.find((c) => c.weight_kg !== null && c.date <= dateMinus7);
  const weightDelta7d = recentWeightCheckin && olderWeightCheckin
    ? Number((recentWeightCheckin.weight_kg! - olderWeightCheckin.weight_kg!).toFixed(1))
    : null;

  // Sono médio 30d
  const last30Sleep = last30.filter((c) => c.sleep_hours !== null);
  const avgSleep30d = last30Sleep.length > 0
    ? last30Sleep.reduce((a, c) => a + c.sleep_hours!, 0) / last30Sleep.length
    : null;

  // Início + semanas ativas — primeira appointment confirmada
  const { data: firstApptData } = await supabase.from("appointments")
    .select("id, available_slots!inner(date)")
    .eq("patient_id", id).eq("status", "confirmed")
    .order("id", { ascending: true }).limit(1).maybeSingle();
  let startDate: string | null = null;
  if (firstApptData?.available_slots) {
    const slot = Array.isArray(firstApptData.available_slots) ? firstApptData.available_slots[0] : firstApptData.available_slots;
    startDate = slot?.date ?? null;
  }
  if (!startDate) startDate = patient.created_at?.split("T")[0] ?? null;
  const weeksActive = startDate
    ? Math.floor((new Date(todayStr).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24 * 7))
    : null;

  // Plano ativo + macros
  const activePlan = (plansRes.data ?? []).find((p) => !p.valid_until || p.valid_until >= todayStr) ?? null;

  const allPlanMeals = (planMealsRes.data ?? []) as Array<{
    id: string; meal_type: string; time: string | null; foods_json: unknown;
    nutrition_plans: { id: string; patient_id: string; valid_from: string; valid_until: string | null; title: string }
                   | { id: string; patient_id: string; valid_from: string; valid_until: string | null; title: string }[]
                   | null;
  }>;
  const activePlanMeals = activePlan
    ? allPlanMeals.filter((m) => {
        const np = Array.isArray(m.nutrition_plans) ? m.nutrition_plans[0] : m.nutrition_plans;
        return np?.id === activePlan.id;
      })
    : [];
  const macroTotals: MacroTotals | null = activePlanMeals.length > 0
    ? aggregatePlanMacros(activePlanMeals.map((m) => ({
        id: m.id, meal_type: m.meal_type, time: m.time, foods_json: m.foods_json,
      })))
    : null;

  // Checkpoints (union de 3 sources)
  const apptsForCheckpointsWithId: AppointmentLite[] = upcomingAppts.map((a) => ({
    id: `appt-${a.date}-${a.time}`,
    type: a.type, status: "confirmed",
    slot: { date: a.date, time: a.time },
  }));
  const examsForCheckpoints: LabExamLite[] = (upcomingExamsRes.data ?? []).map((e) => ({
    id: e.id,
    exam_type: e.lab_name ?? "Exame laboratorial",
    exam_date: e.exam_date,
    status: e.status,
  }));
  const milestonesForCheckpoints: MilestoneLite[] = (milestonesRes.data ?? []).map((m) => ({
    id: m.id, title: m.title, kind: m.kind,
    due_date: m.due_date, completed_at: m.completed_at,
  }));
  const checkpoints: Checkpoint[] = unionUpcoming(
    apptsForCheckpointsWithId, examsForCheckpoints, milestonesForCheckpoints, 20,
  );

  const cockpitData = {
    todayStr,
    streakDays,
    score30dPct,
    score30dDelta,
    weightDelta7d,
    avgSleep30dHours: avgSleep30d,
    startDate,
    weeksActive,
    activePlanTitle: activePlan?.title ?? null,
    checkpoints,
    macroTotals,
    junctionConnected: !!patient.junction_user_id,
  };

  const claimStatus = (profile?.claim_status ?? "claimed") as "claimed" | "unclaimed";
  const inv = inviteRes.data;
  let inviteState: "active" | "expired" | "none" = "none";
  if (inv && !inv.consumed_at && !inv.superseded_at) {
    inviteState = new Date(inv.expires_at).getTime() > Date.now() ? "active" : "expired";
  }
  // === Treino tab data ===
  const workoutPlansRaw = workoutPlansRes.data ?? [];
  const workoutPlans = workoutPlansRaw.map((p) => ({
    id: p.id,
    title: p.title,
    description: p.description,
    day_of_week: p.day_of_week,
    created_at: p.created_at,
    created_by: p.created_by,
    exercise_count: p.workout_plan_exercises?.length ?? 0,
  }));
  const workoutCompletions = workoutCompletionsRes.data ?? [];
  const workoutData = workoutPlans.length > 0 || workoutCompletions.length > 0
    ? { plans: workoutPlans, completions: workoutCompletions }
    : null;

  const medicalEncounters: MedicalEncounterSummary[] = ((medicalEncountersRes.data ?? []) as MedicalEncounterRow[])
    .map((item) => {
      const metadata = item.metadata && typeof item.metadata === "object"
        ? (item.metadata as Record<string, unknown>)
        : {};
      const professionalName = typeof metadata.professional_name === "string"
        ? metadata.professional_name
        : null;
      return {
        id: item.id,
        status: item.status,
        signedAt: item.signed_at,
        signatureHash: item.signature_hash,
        signatureVersion: item.signature_version,
        professionalName,
      };
    });

  const medicalDocuments: MedicalDocumentSummary[] = ((medicalDocumentsRes.data ?? []) as MedicalDocumentRow[])
    .map((item) => ({
      id: item.id,
      title: item.title,
      kind: item.kind,
      source: item.source,
      fileUrl: item.file_url,
      storagePath: item.storage_path,
      mimeType: item.mime_type,
      createdAt: item.created_at,
      encounterId: item.encounter_id,
    }));

  const medicalAudit: MedicalAuditSummary[] = ((medicalAuditRes.data ?? []) as MedicalAuditRow[])
    .map((item) => {
      const payload = item.payload && typeof item.payload === "object"
        ? (item.payload as Record<string, unknown>)
        : {};
      return {
        id: item.id,
        eventType: item.event_type,
        createdAt: item.created_at,
        encounterId: item.encounter_id,
        actorProfileId: item.actor_profile_id,
        subtype: typeof payload.subtype === "string" ? payload.subtype : null,
        title: typeof payload.title === "string" ? payload.title : null,
      };
    });

  // Food logs (refeições registradas pelo paciente, últimos 7 dias) — gera
  // signed URLs em paralelo pra cada photo_path. TTL 1h é seguro pro page load.
  const rawFoodLogs = foodLogsRes.data ?? [];
  const foodLogsWithUrls = await Promise.all(
    rawFoodLogs.map(async (log) => {
      let signed_url: string | null = null;
      if (log.photo_path) {
        const { data: signed } = await supabase.storage
          .from('meal-photos')
          .createSignedUrl(log.photo_path, 60 * 60);
        signed_url = signed?.signedUrl ?? null;
      }
      return { ...log, signed_url };
    }),
  );

  const dm = doctorMetaRes.data;
  const dmProfile = dm?.profiles
    ? Array.isArray(dm.profiles)
      ? dm.profiles[0]
      : dm.profiles
    : null;
  const myDoctorName = dmProfile?.name ?? "";
  const mySpecialty = dm?.specialty ?? "";

  // Progress photos: image_url pode ser URL externa (entradas legadas do médico)
  // OU path do bucket body-photos (uploads do paciente). Gera signed URL pros
  // paths; deixa as URLs externas como estão.
  const rawPhotos = photosRes.data ?? [];
  const photosWithUrls = await Promise.all(
    rawPhotos.map(async (p) => {
      const isExternalUrl = /^https?:\/\//i.test(p.image_url);
      if (isExternalUrl) return { ...p, signed_url: p.image_url };
      const { data: signed } = await supabase.storage
        .from('body-photos')
        .createSignedUrl(p.image_url, 60 * 60);
      return { ...p, signed_url: signed?.signedUrl ?? null };
    }),
  );

  const timelineEvents: PatientTimelineEvent[] = [
    ...checkinsTyped.slice(0, 35).flatMap((checkin) => {
      const occurredAt = eventDate(checkin.date);
      if (!occurredAt) return [];
      const details = [
        checkin.weight_kg != null ? `${checkin.weight_kg} kg` : null,
        checkin.sleep_hours != null ? `${checkin.sleep_hours}h sono` : null,
        checkin.trained ? "treinou" : null,
        checkin.mood ? `humor ${checkin.mood}` : null,
      ].filter(Boolean).join(" · ");
      return [{
        id: `checkin-${checkin.date}`,
        kind: "checkin" as const,
        occurredAt,
        title: "Check-in enviado",
        description: details || "Registro diário recebido do paciente.",
        meta: checkin.source ?? null,
        tone: checkin.trained ? "success" as const : "neutral" as const,
      }];
    }),
    ...foodLogsWithUrls.slice(0, 30).flatMap((log) => {
      const occurredAt = eventDate(log.logged_at ?? log.date);
      if (!occurredAt) return [];
      const macros = [
        log.total_kcal != null ? `${Math.round(Number(log.total_kcal))} kcal` : null,
        log.total_protein_g != null ? `${Math.round(Number(log.total_protein_g))}g P` : null,
        log.total_carb_g != null ? `${Math.round(Number(log.total_carb_g))}g C` : null,
        log.total_fat_g != null ? `${Math.round(Number(log.total_fat_g))}g G` : null,
      ].filter(Boolean).join(" · ");
      return [{
        id: `meal-${log.id}`,
        kind: "meal" as const,
        occurredAt,
        title: `${mealLabel(log.meal_slot)} registrada`,
        description: macros || "Foto/refeição registrada pelo paciente.",
        meta: log.confidence != null ? `${Math.round(Number(log.confidence) * 100)}% confiança` : null,
        tone: "accent" as const,
      }];
    }),
    ...workoutCompletions.slice(0, 20).flatMap((completion) => {
      const occurredAt = eventDate(completion.completed_at ?? completion.date);
      if (!occurredAt) return [];
      return [{
        id: `workout-${completion.id}`,
        kind: "workout" as const,
        occurredAt,
        title: "Treino concluído",
        description: completion.title ?? "Sessão registrada no app.",
        meta: completion.duration_min ? `${completion.duration_min} min` : null,
        tone: "success" as const,
      }];
    }),
    ...(appointmentsRes.data ?? []).slice(0, 12).flatMap((appointment) => {
      const occurredAt = eventDate(appointment.created_at);
      if (!occurredAt) return [];
      return [{
        id: `appointment-${appointment.id}`,
        kind: "appointment" as const,
        occurredAt,
        title: "Consulta registrada",
        description: `${appointment.type ?? "Consulta"} · ${appointment.status ?? "status aberto"}`,
        meta: appointment.status,
        tone: appointment.status === "confirmed" ? "success" as const : "warning" as const,
      }];
    }),
    ...(paymentsRes.data ?? []).slice(0, 16).flatMap((payment) => {
      const occurredAt = eventDate(payment.paid_at ?? payment.created_at);
      if (!occurredAt) return [];
      const amount = Number(payment.amount ?? 0);
      return [{
        id: `payment-${payment.id}`,
        kind: "payment" as const,
        occurredAt,
        title: `Pagamento ${paymentStatusLabel(payment.status).toLowerCase()}`,
        description: `R$ ${amount.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        meta: paymentStatusLabel(payment.status),
        tone: payment.status === "paid" ? "success" as const : payment.status === "overdue" ? "danger" as const : "warning" as const,
      }];
    }),
    ...(plansRes.data ?? []).slice(0, 8).flatMap((plan) => {
      const occurredAt = eventDate(plan.valid_from);
      if (!occurredAt) return [];
      return [{
        id: `plan-${plan.id}`,
        kind: "plan" as const,
        occurredAt,
        title: "Plano alimentar iniciado",
        description: plan.title,
        meta: plan.valid_until ? `até ${plan.valid_until.split("-").reverse().join("/")}` : "sem vencimento",
        tone: "purple" as const,
      }];
    }),
    ...(examsRes.data ?? []).slice(0, 10).flatMap((exam) => {
      const occurredAt = eventDate(exam.exam_date);
      if (!occurredAt) return [];
      return [{
        id: `exam-${exam.id}`,
        kind: "exam" as const,
        occurredAt,
        title: exam.lab_name ?? "Exame registrado",
        description: exam.status ?? "Marcador de saúde salvo no prontuário.",
        meta: "exame",
        tone: "neutral" as const,
      }];
    }),
    ...photosWithUrls.slice(0, 10).flatMap((photo) => {
      const occurredAt = eventDate(photo.taken_at);
      if (!occurredAt) return [];
      return [{
        id: `photo-${photo.id}`,
        kind: "photo" as const,
        occurredAt,
        title: "Foto de progresso adicionada",
        description: "Registro visual disponível para comparação de evolução.",
        meta: photo.angle ?? null,
        tone: "purple" as const,
      }];
    }),
    ...medicalDocuments.slice(0, 8).flatMap((document) => {
      const occurredAt = eventDate(document.createdAt);
      if (!occurredAt) return [];
      return [{
        id: `medical-document-${document.id}`,
        kind: "medical" as const,
        occurredAt,
        title: document.title,
        description: `Documento ${document.kind} anexado ao prontuário.`,
        meta: document.source ?? "prontuário",
        tone: "neutral" as const,
      }];
    }),
    ...medicalAudit.slice(0, 8).flatMap((audit) => {
      const occurredAt = eventDate(audit.createdAt);
      if (!occurredAt) return [];
      return [{
        id: `medical-audit-${audit.id}`,
        kind: "medical" as const,
        occurredAt,
        title: audit.title ?? "Evento de prontuário",
        description: audit.subtype ?? audit.eventType,
        meta: "auditado",
        tone: "neutral" as const,
      }];
    }),
  ]
    .sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime())
    .slice(0, 60);

  return (
    <div data-design="2.0" className="max-w-7xl mx-auto">
      {claimStatus === "unclaimed" && (
        <div className="space-y-2 mb-4">
          <DraftBanner
            patientId={id}
            patientName={profile?.name ?? ""}
            patientPhone={profile?.phone ?? null}
            inviteState={inviteState}
            createdAt={inv?.created_at ?? null}
            doctorName={myDoctorName}
            doctorSpecialty={mySpecialty}
          />
          <div className="flex justify-end">
            <DeleteDraftButton patientId={id} patientName={profile?.name ?? ""} />
          </div>
        </div>
      )}

      {birthdayToday && (
        <div className="mb-4 rounded-card border border-brand-primary/30 bg-brand-primary-soft-10 px-5 py-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-brand-primary-soft-15 flex items-center justify-center flex-shrink-0">
            <Cake size={18} className="text-brand-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-text-primary">
              Hoje é aniversário de {profile?.name ?? "seu paciente"}
              {age !== null && <> — {age} anos</>}
            </p>
            <p className="text-xs text-text-muted mt-0.5">
              Um cuidado a mais hoje fortalece o vínculo do ano inteiro. Que tal mandar uma mensagem ou um pequeno mimo?
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] xl:grid-cols-[340px_1fr] gap-4 lg:gap-6">
        <CockpitSidebar
          patientId={id}
          name={profile?.name ?? "—"}
          avatarUrl={profile?.avatar_url ?? null}
          age={age}
          sex={patient.sex}
          heightCm={patient.height_cm}
          phone={profile?.phone ?? null}
          tier={patient.subscription_tier ?? "free"}
          streakDays={streakDays}
          score30dPct={score30dPct}
          score30dDelta={score30dDelta}
          latestWeight={latestWeight}
          weightDelta7d={weightDelta7d}
          nextAppointment={nextAppt}
          context={{
            goal: patient.goal,
            dietaryRestrictionsArr: patient.dietary_restrictions ?? [],
            allergiesText: anamneseRes.data
              ? [anamneseRes.data.allergies, anamneseRes.data.food_aversions].filter(Boolean).join(' · ') || null
              : null,
            patologias: anamneseRes.data?.personal_history ?? null,
            medications: anamneseRes.data?.medications ?? null,
            activityLevel: patient.activity_level,
            habitsPhysicalActivity: anamneseRes.data?.habits_physical_activity ?? null,
            avgSleep30dHours: avgSleep30d,
            startDate,
            weeksActive,
            activePlanTitle: activePlan?.title ?? null,
          }}
        />
        <div className="min-w-0">
          <PatientProfileShell
            patientId={id}
            doctorId={doctorId}
            doctorSpecialty={dm?.specialty ?? null}
            patientContraindications={patient.contraindications ?? []}
            patientName={profile?.name ?? ""}
            patientInfo={{ age, weight: latestWeight, sex: patient.sex, observations: patient.observations, goal: patient.goal, latestBodyComp }}
            cockpitData={cockpitData}
            checkins={checkinsTyped} bodyComps={bodyComps}
            appointments={appointmentsRes.data ?? []}
            anamnese={anamneseRes.data ?? null}
            energyCalcs={energyRes.data ?? []}
            consultations={consultationsRes.data ?? []}
            guidelines={guidelinesRes.data ?? []}
            supplements={supplementsRes.data ?? []}
            exams={examsRes.data ?? []}
            photos={photosWithUrls}
            plans={plansRes.data ?? []}
            workoutData={workoutData}
            payments={paymentsRes.data ?? []}
            mealLogs={foodLogsWithUrls}
            medicalRecord={{ encounters: medicalEncounters, documents: medicalDocuments, audit: medicalAudit }}
            timelineEvents={timelineEvents}
          />
        </div>
      </div>
    </div>
  );
}

