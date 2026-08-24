import { type NextRequest, NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

// GET /api/payments/status?appointment_id=<uuid>
// Usado pelo /pagar/[appointment_id] pra fazer poll do status.
// Auth: só dono do appointment (paciente) ou doctor/admin podem consultar.

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const appointmentId = request.nextUrl.searchParams.get("appointment_id");
  if (!appointmentId) {
    return NextResponse.json({ error: "Missing appointment_id" }, { status: 400 });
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
      id,
      patients!appointments_patient_id_fkey ( profiles!patients_profile_id_fkey ( user_id ) ),
      payments ( status )
    `)
    .eq("id", appointmentId)
    .maybeSingle();

  if (!appt) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const patient = Array.isArray(appt.patients) ? appt.patients[0] : appt.patients;
  const profile = Array.isArray(patient?.profiles) ? patient?.profiles[0] : patient?.profiles;
  const ownerUserId = profile?.user_id;

  const { data: viewerProfile } = await admin
    .from("profiles").select("role").eq("user_id", user.id).single();
  const isStaff = viewerProfile?.role === "doctor" || viewerProfile?.role === "admin";

  if (ownerUserId !== user.id && !isStaff) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const payment = Array.isArray(appt.payments) ? appt.payments[0] : appt.payments;
  return NextResponse.json({ status: payment?.status ?? "pending" });
}
