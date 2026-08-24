import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Resend } from "resend";
import { requireRoleApi } from "@/lib/auth/require";
import { createClient } from "@/lib/supabase/server";
import { buildEmailPayload } from "@/lib/invitations/templates";

const Body = z.object({
  patient_id: z.string().uuid(),
  invite_url: z.string().url(),
  to_email: z.string().email(),
});

export async function POST(request: NextRequest) {
  const auth = await requireRoleApi(["doctor"]);
  if (!auth.ok) {
    return NextResponse.json({ error: "unauthorized" }, { status: auth.status });
  }

  const parse = Body.safeParse(await request.json());
  if (!parse.success) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }
  const { patient_id, invite_url, to_email } = parse.data;

  const supabase = await createClient();

  const { data: patient } = await supabase
    .from("patients")
    .select(
      `id, assigned_doctor_id, profiles:profile_id ( name )`,
    )
    .eq("id", patient_id)
    .single();
  if (!patient) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const { data: doctor } = await supabase
    .from("doctors")
    .select(`id, specialty, profiles:profile_id ( name )`)
    .eq("profile_id", auth.ctx.profile.id)
    .single();
  if (!doctor || doctor.id !== patient.assigned_doctor_id) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const patientProf = Array.isArray(patient.profiles)
    ? patient.profiles[0]
    : patient.profiles;
  const doctorProf = Array.isArray(doctor.profiles)
    ? doctor.profiles[0]
    : doctor.profiles;

  const payload = buildEmailPayload({
    to: to_email,
    patientName: patientProf?.name ?? "",
    doctorName: doctorProf?.name ?? "",
    specialty: doctor.specialty ?? "",
    inviteUrl: invite_url,
  });

  const apiKey = process.env.RESEND_API_KEY;
  const fromAddr = process.env.RESEND_FROM_EMAIL ?? "Apexy <noreply@apexy.app>";
  if (!apiKey) {
    return NextResponse.json(
      { error: "resend_not_configured" },
      { status: 500 },
    );
  }

  const resend = new Resend(apiKey);
  const { error: sendErr } = await resend.emails.send({
    from: fromAddr,
    to: payload.to,
    subject: payload.subject,
    html: payload.html,
    text: payload.text,
  });
  if (sendErr) {
    return NextResponse.json(
      { error: "send_failed", detail: sendErr.message },
      { status: 502 },
    );
  }

  return NextResponse.json({ ok: true });
}
