import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { data: profile } = await supabase.from("profiles").select("id").eq("user_id", user.id).maybeSingle();
  const { data: patient } = await supabase.from("patients").select("id").eq("profile_id", profile?.id ?? "").maybeSingle();
  if (!patient) return NextResponse.json({ subscription: null });

  const { data: sub } = await supabase
    .from("patient_subscriptions")
    .select("*")
    .eq("patient_id", patient.id)
    .in("status", ["active", "past_due"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!sub) return NextResponse.json({ subscription: null });

  const { data: assignmentsRaw } = await supabase
    .from("specialist_assignments")
    .select(`
      id, doctor_id, monthly_specialist_amount_cents, started_at, ended_at,
      doctor:doctors!inner(specialty, profile:profiles!inner(name, avatar_url))
    `)
    .eq("subscription_id", sub.id)
    .is("ended_at", null);

  const assignments = (assignmentsRaw ?? []).map((a) => {
    const doctor = Array.isArray(a.doctor) ? a.doctor[0] : a.doctor;
    const dProfile = doctor ? (Array.isArray(doctor.profile) ? doctor.profile[0] : doctor.profile) : null;
    return {
      id: a.id,
      doctorId: a.doctor_id,
      name: dProfile?.name ?? "Especialista",
      avatar_url: dProfile?.avatar_url ?? null,
      specialty: doctor?.specialty ?? "",
      monthly_price_cents: a.monthly_specialist_amount_cents,
    };
  });

  return NextResponse.json({ subscription: sub, assignments });
}
