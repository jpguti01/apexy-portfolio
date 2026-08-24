// src/app/api/public/agendar/route.ts
import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { createPixCharge } from "@/lib/abacatepay/client";
import { ACQUISITION_COOKIE, parseAcquisitionSource } from "@/lib/marketplace/attribution";
import { readAttrCookie, clearAttrCookie } from "@/lib/marketplace/attribution-server";
import { awardPointsSafe } from "@/lib/rewards";
import { consumeApiRateLimit, rateLimitResponse } from "@/lib/security/rate-limit";
import { checkPasswordPolicy } from "@/lib/security/password-policy";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  slot_id: z.string().uuid(),
  signup: z.object({
    name: z.string().trim().min(2).max(120),
    email: z.string().email(),
    phone: z.string().trim().min(8).max(20),
    cpf: z.string().regex(/^[0-9]{11}$/, "CPF deve ter 11 dígitos numéricos"),
    password: z.string().max(72),
  }).optional(),
  notes: z.string().max(500).optional(),
});

export async function POST(request: NextRequest) {
  const rateLimit = await consumeApiRateLimit(request, {
    scope: "public-booking",
    limit: 10,
    windowSeconds: 60 * 60,
    failClosed: true,
  });
  if (!rateLimit.allowed) return rateLimitResponse(rateLimit);

  let parsed;
  try {
    parsed = bodySchema.safeParse(await request.json());
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }
  const { slot_id, signup, notes } = parsed.data;

  // 1. Resolver paciente: ou usuário logado, ou cria via signup inline.
  const userClient = await createClient();
  const { data: { user } } = await userClient.auth.getUser();

  const admin = createAdminClient();
  let patientId: string;
  let patientName: string;
  let patientPhone: string | null;
  let patientCpf: string;
  let patientEmail: string;

  if (user) {
    const { data: profile, error: profileLookupErr } = await admin
      .from("profiles").select("id, role, name, phone, cpf").eq("user_id", user.id).single();
    if (profileLookupErr) console.error("[agendar] profile lookup error", profileLookupErr);
    if (!profile || profile.role !== "patient") {
      return NextResponse.json({ error: "User is not a patient" }, { status: 403 });
    }
    if (!profile.cpf) {
      return NextResponse.json({ error: "CPF_REQUIRED" }, { status: 400 });
    }
    const { data: patient } = await admin
      .from("patients").select("id").eq("profile_id", profile.id).maybeSingle();
    if (!patient) return NextResponse.json({ error: "Patient row missing" }, { status: 500 });
    patientId = patient.id;
    patientName = profile.name;
    patientPhone = profile.phone;
    patientCpf = profile.cpf;
    patientEmail = user.email ?? "";
    if (!patientEmail) {
      return NextResponse.json({ error: "User email missing" }, { status: 500 });
    }
  } else {
    if (!signup) return NextResponse.json({ error: "Signup data required" }, { status: 400 });
    const passwordPolicy = await checkPasswordPolicy(signup.password);
    if (!passwordPolicy.ok) {
      return NextResponse.json({ error: passwordPolicy.code }, { status: 422 });
    }

    const { data: created, error: signupErr } = await admin.auth.admin.createUser({
      email: signup.email, password: signup.password, email_confirm: true,
    });
    if (signupErr || !created?.user) {
      return NextResponse.json({ error: signupErr?.message ?? "Signup failed" }, { status: 400 });
    }
    const newUserId = created.user.id;

    const { data: profile, error: profileErr } = await admin
      .from("profiles")
      .insert({ user_id: newUserId, role: "patient", name: signup.name, phone: signup.phone, cpf: signup.cpf })
      .select("id").single();
    if (profileErr || !profile) {
      // Rollback: orfao em auth.users sem profile travaria signup futuro com mesmo email.
      await admin.auth.admin.deleteUser(newUserId);
      const dupCpf = profileErr?.code === "23505";
      return NextResponse.json(
        { error: dupCpf ? "CPF já cadastrado. Faça login." : profileErr?.message ?? "Profile create failed" },
        { status: dupCpf ? 409 : 500 },
      );
    }
    const { data: patient, error: patientErr } = await admin
      .from("patients").insert({ profile_id: profile.id }).select("id").single();
    if (patientErr || !patient) {
      // Rollback completo: profile + auth user.
      await admin.from("profiles").delete().eq("id", profile.id);
      await admin.auth.admin.deleteUser(newUserId);
      return NextResponse.json({ error: patientErr?.message ?? "Patient create failed" }, { status: 500 });
    }
    patientId = patient.id;
    patientName = signup.name;
    patientPhone = signup.phone;
    patientCpf = signup.cpf;
    patientEmail = signup.email;
  }

  // 2. Atomic claim do slot + descobrir doctor + price.
  const { data: claimed, error: claimErr } = await admin
    .from("available_slots")
    .update({ is_available: false })
    .eq("id", slot_id).eq("is_available", true)
    .select("id, doctor_id, date, time").maybeSingle();
  if (claimErr) return NextResponse.json({ error: "Claim failed" }, { status: 500 });
  if (!claimed) return NextResponse.json({ error: "Slot unavailable" }, { status: 409 });

  const { data: settings } = await admin
    .from("doctor_settings").select("price_primeira_consulta")
    .eq("doctor_id", claimed.doctor_id).maybeSingle();
  const amount = Number(settings?.price_primeira_consulta ?? 0);
  if (!amount || amount <= 0) {
    await admin.from("available_slots").update({ is_available: true }).eq("id", slot_id);
    return NextResponse.json({ error: "Doctor has no public price configured" }, { status: 400 });
  }

  // 3. Atribuição a partir do cookie.
  const acqSource = parseAcquisitionSource(request.cookies.get(ACQUISITION_COOKIE)?.value ?? null);

  // 3b. Last-touch attribution (apx_attr) — só aplica se o cookie é do mesmo
  //     doctor que está sendo agendado. Cross-doctor: ignora silenciosamente.
  const attr = await readAttrCookie();
  const sameDoctor = !!attr && attr.doctor_id === claimed.doctor_id;
  const attributionFields = sameDoctor && attr
    ? {
        attributed_content_kind: attr.kind,
        attributed_content_id: attr.id,
        attributed_source: attr.source,
      }
    : {};

  // 4. Criar appointment.
  const { data: appt, error: apptErr } = await admin
    .from("appointments")
    .insert({
      patient_id: patientId, doctor_id: claimed.doctor_id, slot_id: claimed.id,
      type: "primeira_consulta", status: "aguardando_pagamento",
      notes: notes ?? null, acquisition_source: acqSource,
      ...attributionFields,
    })
    .select("id").single();
  if (apptErr || !appt) {
    await admin.from("available_slots").update({ is_available: true }).eq("id", slot_id);
    return NextResponse.json({ error: "Appointment create failed" }, { status: 500 });
  }

  // Após insert bem-sucedido: limpa cookie pra não atribuir o próximo
  // appointment ao mesmo conteúdo.
  if (sameDoctor) {
    await clearAttrCookie();
  }

  // Apex Rewards — paciente novo via marketplace (sameDoctor = atribuído via
  // share-link/blog/conteúdo dele). Idempotência via reference_id (appointment_id).
  if (sameDoctor) {
    awardPointsSafe({
      doctorId: claimed.doctor_id,
      action: "marketplace_lead",
      referenceId: appt.id,
      metadata: { attribution_kind: attr?.kind, attribution_id: attr?.id },
    }).catch(() => { /* swallowed already by awardPointsSafe */ });
  }

  // 5. AbacatePay charge.
  const charge = await createPixCharge({
    amount,
    description: `Primeira consulta — ${claimed.date} ${claimed.time.slice(0, 5)}`,
    customer: {
      name: patientName,
      taxId: patientCpf,
      email: patientEmail,
      cellphone: patientPhone ?? "",
    },
    externalId: appt.id,
  }).catch((err) => {
    console.error("[agendar] AbacatePay charge error", err);
    return null;
  });
  if (!charge) {
    await admin.from("appointments").delete().eq("id", appt.id);
    await admin.from("available_slots").update({ is_available: true }).eq("id", slot_id);
    return NextResponse.json({ error: "AbacatePay charge failed" }, { status: 502 });
  }

  // 6. Persistir payment row. AbacatePay Transparente não retorna hosted URL —
  //    armazenamos brCode + brCodeBase64 pra renderizar QR no nosso /pagar.
  const { error: payErr } = await admin.from("payments").insert({
    appointment_id: appt.id,
    abacatepay_id: charge.id,
    abacatepay_link: `/pagar/${appt.id}`,
    pix_brcode: charge.brCode,
    pix_brcode_base64: charge.brCodeBase64,
    amount,
    provider: "abacatepay",
    provider_payment_id: charge.id,
    provider_status: "pending",
    checkout_currency: "BRL",
    checkout_amount_cents: Math.round(amount * 100),
    status: "pending",
  });
  if (payErr) {
    console.error("[agendar] payments insert failed", payErr);
    await admin.from("appointments").delete().eq("id", appt.id);
    await admin.from("available_slots").update({ is_available: true }).eq("id", slot_id);
    return NextResponse.json({ error: "Payment record failed" }, { status: 500 });
  }

  return NextResponse.json({
    appointment_id: appt.id,
    payment_link: `/pagar/${appt.id}`,
    acquisition_source: acqSource,
  });
}
