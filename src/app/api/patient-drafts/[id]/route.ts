import { NextRequest, NextResponse } from "next/server";
import { requireRoleApi } from "@/lib/auth/require";
import { createClient, createAdminClient } from "@/lib/supabase/server";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireRoleApi(["doctor"]);
  if (!auth.ok) {
    return NextResponse.json({ error: "unauthorized" }, { status: auth.status });
  }

  const { id: patientId } = await params;
  const supabase = await createClient();
  const admin = createAdminClient();

  const { data: patient } = await supabase
    .from("patients")
    .select(
      "id, profile_id, assigned_doctor_id, profiles!patients_profile_id_fkey(claim_status)",
    )
    .eq("id", patientId)
    .single();
  if (!patient) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const profileRow = Array.isArray(patient.profiles)
    ? patient.profiles[0]
    : patient.profiles;
  if (profileRow?.claim_status !== "unclaimed") {
    return NextResponse.json({ error: "not_a_draft" }, { status: 409 });
  }

  const { data: doctor } = await supabase
    .from("doctors")
    .select("id")
    .eq("profile_id", auth.ctx.profile.id)
    .single();
  if (!doctor || doctor.id !== patient.assigned_doctor_id) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  // Cascade: profiles ON DELETE CASCADE → patients → patient_invitations,
  // anamneses, nutrition_plans, workout_plans, body_compositions, etc.
  const { error } = await admin
    .from("profiles")
    .delete()
    .eq("id", patient.profile_id);
  if (error) {
    return NextResponse.json(
      { error: "delete_failed", message: error.message },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}
