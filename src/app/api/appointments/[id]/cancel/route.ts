import { type NextRequest, NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

// POST /api/appointments/[id]/cancel
// Paciente cancela a própria consulta. Libera o slot. Cobrança AbacatePay
// expira sozinha (PIX não tem endpoint de cancel — só aguardar expiresIn).

export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;

export async function POST(_request: NextRequest, { params }: { params: Params }) {
  const { id: appointmentId } = await params;
  if (!appointmentId) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();

  const { data: appt } = await admin
    .from("appointments")
    .select(`
      id, status, slot_id,
      patient:patients (
        profile:profiles!patients_profile_id_fkey ( user_id )
      )
    `)
    .eq("id", appointmentId)
    .maybeSingle();

  if (!appt) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Só dono pode cancelar via essa rota (admin/doctor usam DELETE /api/appointments)
  const patient = Array.isArray(appt.patient) ? appt.patient[0] : appt.patient;
  const profile = Array.isArray(patient?.profile) ? patient?.profile[0] : patient?.profile;
  if (profile?.user_id !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (appt.status === "cancelled") {
    return NextResponse.json({ ok: true, alreadyCancelled: true });
  }

  // Marca payment como cancelled (best effort — webhook ainda pode chegar e reverter
  // pra paid se o paciente cancelou depois de pagar)
  await admin.from("payments").update({ status: "cancelled" }).eq("appointment_id", appointmentId);
  await admin.from("appointments").update({ status: "cancelled" }).eq("id", appointmentId);

  if (appt.slot_id) {
    await admin.from("available_slots").update({ is_available: true }).eq("id", appt.slot_id);
  }

  return NextResponse.json({ ok: true });
}
