import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { hashToken } from "@/lib/invitations/token";
import { classifyInvitationState } from "@/lib/invitations/lifecycle";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");
  if (!token) {
    return NextResponse.json({ status: "invalid" });
  }

  const admin = createAdminClient();
  const tokenHash = hashToken(token);

  const { data: invitation } = await admin
    .from("patient_invitations")
    .select(
      `id, expires_at, consumed_at, superseded_at, patient_id, doctor_id,
       patients:patient_id (
         id,
         profiles:profile_id ( name )
       ),
       doctors:doctor_id (
         id, specialty, crn,
         profiles:profile_id ( name, avatar_url )
       )`,
    )
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (!invitation) {
    return NextResponse.json({ status: "invalid" });
  }
  if (classifyInvitationState(invitation) !== "active") {
    return NextResponse.json({ status: "invalid" });
  }

  const patient = Array.isArray(invitation.patients)
    ? invitation.patients[0]
    : invitation.patients;
  const doctor = Array.isArray(invitation.doctors)
    ? invitation.doctors[0]
    : invitation.doctors;
  const patientProfile = patient
    ? Array.isArray(patient.profiles)
      ? patient.profiles[0]
      : patient.profiles
    : null;
  const doctorProfile = doctor
    ? Array.isArray(doctor.profiles)
      ? doctor.profiles[0]
      : doctor.profiles
    : null;

  const [nutRes, wkRes, anaRes] = await Promise.all([
    admin
      .from("nutrition_plans")
      .select("id", { count: "exact", head: true })
      .eq("patient_id", invitation.patient_id),
    admin
      .from("workout_plans")
      .select("id", { count: "exact", head: true })
      .eq("patient_id", invitation.patient_id),
    admin
      .from("anamneses")
      .select("id", { count: "exact", head: true })
      .eq("patient_id", invitation.patient_id),
  ]);

  return NextResponse.json({
    status: "valid",
    patient: { name: patientProfile?.name ?? "" },
    doctor: {
      name: doctorProfile?.name ?? "",
      avatar_url: doctorProfile?.avatar_url ?? null,
      specialty: doctor?.specialty ?? "",
      registration: doctor?.crn ?? null,
    },
    summary: {
      has_nutrition_plan: (nutRes.count ?? 0) > 0,
      has_workout_plan: (wkRes.count ?? 0) > 0,
      has_anamnese: (anaRes.count ?? 0) > 0,
    },
  });
}
