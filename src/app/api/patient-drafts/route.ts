import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRoleApi } from "@/lib/auth/require";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { isValidCpf, unmaskCpf } from "@/lib/cpf";
import { checkCpfConflict } from "@/lib/patient-drafts/conflict";
import { checkDraftQuota } from "@/lib/patient-drafts/quota";
import { generateInviteToken } from "@/lib/invitations/token";
import { computeInvitationExpiry } from "@/lib/invitations/lifecycle";

const Body = z.object({
  name: z.string().min(2),
  cpf: z.string(),
  phone: z.string().optional().nullable(),
  email: z.string().email().optional().nullable(),
  rg: z.string().optional().nullable(),
  birth_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .nullable(),
  goal: z.string().max(200).optional().nullable(),
  observations: z.string().max(2000).optional().nullable(),
});

export async function POST(request: NextRequest) {
  // 1. Auth gate — deve ser o primeiro check
  const auth = await requireRoleApi(["doctor"]);
  if (!auth.ok) {
    return NextResponse.json({ error: "unauthorized" }, { status: auth.status });
  }

  // 2. Validação do body
  const parse = Body.safeParse(await request.json());
  if (!parse.success) {
    return NextResponse.json(
      { error: "invalid_body", issues: parse.error.issues },
      { status: 400 },
    );
  }
  const body = parse.data;

  // 3. Pelo menos um canal de convite
  if (!body.phone && !body.email) {
    return NextResponse.json(
      { error: "need_invite_channel" },
      { status: 400 },
    );
  }

  // 4. Validar CPF
  const cpfDigits = unmaskCpf(body.cpf);
  if (!isValidCpf(cpfDigits)) {
    return NextResponse.json({ error: "cpf_invalid" }, { status: 400 });
  }

  const supabase = await createClient();
  const admin = createAdminClient();

  // 5. Resolver doctors.id pelo profile autenticado
  const { data: doctor } = await supabase
    .from("doctors")
    .select("id")
    .eq("profile_id", auth.ctx.profile.id)
    .single();
  if (!doctor) {
    return NextResponse.json({ error: "doctor_not_found" }, { status: 403 });
  }

  // 6. Cota diária — verifica antes de qualquer escrita
  const quota = await checkDraftQuota(admin, doctor.id);
  if (!quota.allowed) {
    return NextResponse.json(
      { error: "quota_exceeded", limit: quota.limit, used: quota.used },
      { status: 429 },
    );
  }

  // 7. Conflito de CPF
  const conflict = await checkCpfConflict(admin, cpfDigits, doctor.id);
  if (conflict.kind === "already_active") {
    return NextResponse.json({ error: "cpf_already_active" }, { status: 409 });
  }
  if (conflict.kind === "drafted_by_other") {
    return NextResponse.json(
      { error: "cpf_drafted_by_other" },
      { status: 409 },
    );
  }
  if (conflict.kind === "already_yours") {
    // Frontend redireciona para a ficha existente
    const { data: existingPatient } = await admin
      .from("patients")
      .select("id")
      .eq("profile_id", conflict.profileId)
      .single();
    return NextResponse.json({
      ok: true,
      already_yours: true,
      patient_id: existingPatient?.id ?? null,
    });
  }

  // 8. Criar profile (rascunho — sem user_id)
  const { data: profile, error: profileErr } = await admin
    .from("profiles")
    .insert({
      role: "patient",
      name: body.name,
      phone: body.phone ?? null,
      cpf: cpfDigits,
      rg: body.rg ?? null,
      claim_status: "unclaimed",
      user_id: null,
      created_by_doctor_id: doctor.id,
    })
    .select("id")
    .single();
  if (profileErr || !profile) {
    return NextResponse.json({ error: "profile_insert_failed" }, { status: 500 });
  }

  // 9. Criar patient
  const { data: patient, error: patientErr } = await admin
    .from("patients")
    .insert({
      profile_id: profile.id,
      birth_date: body.birth_date ?? null,
      goal: body.goal ?? null,
      observations: body.observations ?? null,
      assigned_doctor_id: doctor.id,
    })
    .select("id")
    .single();
  if (patientErr || !patient) {
    // Rollback: apaga profile (patient ainda não existe)
    await admin.from("profiles").delete().eq("id", profile.id);
    return NextResponse.json({ error: "patient_insert_failed" }, { status: 500 });
  }

  // 10. Gerar convite
  const { raw, hash } = generateInviteToken();
  const expiresAt = computeInvitationExpiry();

  const { error: invErr } = await admin.from("patient_invitations").insert({
    patient_id: patient.id,
    doctor_id: doctor.id,
    token_hash: hash,
    expires_at: expiresAt.toISOString(),
  });
  if (invErr) {
    // Rollback completo: apaga profile (cascade apaga patient via FK)
    await admin.from("profiles").delete().eq("id", profile.id);
    return NextResponse.json(
      { error: "invitation_insert_failed" },
      { status: 500 },
    );
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://apexy.app";
  return NextResponse.json({
    ok: true,
    patient_id: patient.id,
    invite_url: `${appUrl}/i/${raw}`,
    expires_at: expiresAt.toISOString(),
  });
}
