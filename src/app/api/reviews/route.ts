import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { validateReviewComment } from "@/lib/marketplace/review-filters";
import { formatDisplayName } from "@/lib/marketplace/display-name";
import { awardPointsSafe } from "@/lib/rewards";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  appointment_id: z.string().uuid(),
  stars: z.number().int().min(1).max(5),
  comment: z.string().max(1000).optional().nullable(),
  photo_url: z.string().url().optional().nullable(),
});

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let parsed;
  try {
    parsed = bodySchema.safeParse(await request.json());
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }
  const { appointment_id, stars, comment, photo_url } = parsed.data;

  const filter = validateReviewComment(comment ?? null);
  if (!filter.ok) {
    return NextResponse.json(
      { error: `Comentário contém conteúdo não permitido (motivo: ${filter.reason})` },
      { status: 400 },
    );
  }

  const admin = createAdminClient();

  const { data: appt } = await admin
    .from("appointments")
    .select(`
      id, doctor_id, patient_id, status,
      slot:available_slots ( date, time ),
      patients ( profile:profiles!patients_profile_id_fkey ( user_id, name ) )
    `)
    .eq("id", appointment_id)
    .maybeSingle();

  if (!appt) {
    return NextResponse.json({ error: "Appointment não encontrado" }, { status: 404 });
  }
  if (appt.status !== "confirmed" && appt.status !== "completed") {
    return NextResponse.json({ error: "Appointment não está confirmada" }, { status: 400 });
  }

  type SlotShape = { date: string; time: string };
  const slot = (Array.isArray(appt.slot) ? appt.slot[0] : appt.slot) as SlotShape | null;
  if (!slot) {
    return NextResponse.json({ error: "Slot ausente" }, { status: 500 });
  }
  const slotDate = new Date(`${slot.date}T${slot.time}`);
  if (slotDate.getTime() > Date.now()) {
    return NextResponse.json({ error: "Avaliação só após a consulta" }, { status: 400 });
  }

  type PatientShape = { profile: { user_id: string; name: string } | { user_id: string; name: string }[] | null };
  const patient = (Array.isArray(appt.patients) ? appt.patients[0] : appt.patients) as PatientShape | null;
  const patientProfile = patient?.profile && (Array.isArray(patient.profile) ? patient.profile[0] : patient.profile);
  if (!patientProfile || patientProfile.user_id !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const display_name = formatDisplayName(patientProfile.name);

  const { data: inserted, error } = await admin
    .from("doctor_reviews")
    .insert({
      appointment_id,
      doctor_id: appt.doctor_id,
      patient_id: appt.patient_id,
      stars,
      comment: comment ?? null,
      photo_url: photo_url ?? null,
      display_name,
      status: "published",
    })
    .select("id")
    .single();

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({ error: "Você já avaliou esta consulta" }, { status: 409 });
    }
    console.error("[reviews.create]", error);
    return NextResponse.json({ error: "Falha ao salvar review" }, { status: 500 });
  }

  // Apex Rewards — só pontua avaliação 5★. Idempotência via reference_id (review id).
  if (stars === 5) {
    awardPointsSafe({
      doctorId: appt.doctor_id,
      action: "review_5_star",
      referenceId: inserted.id,
    }).catch(() => { /* swallowed */ });
  }

  // Trigger achievement check AFTER persist — paciente que avaliou
  if (appt.patient_id) {
    try {
      const { checkAchievements } = await import("@/lib/achievements/check");
      await checkAchievements(admin, appt.patient_id, ["journey"]);
    } catch (err) {
      console.error("[achievements] journey trigger falhou", err);
    }
  }

  return NextResponse.json({ ok: true, id: inserted.id, display_name });
}
