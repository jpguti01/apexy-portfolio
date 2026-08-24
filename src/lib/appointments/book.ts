import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import {
  createCheckout,
  createCustomer,
  createPixCharge,
  createProduct,
} from "@/lib/abacatepay/client";
import { sendText } from "@/lib/whatsapp/evolution";
import { incrementConsultationQuota } from "@/lib/specialist/consultations";

export type AppointmentPaymentMethod = "pix" | "card";

export type BookAppointmentInput = {
  patient_id: string;
  doctor_id: string;
  slot_id: string;
  type: 'primeira_consulta' | 'retorno' | 'reagendamento';
  amount: number;
  paymentMethod?: AppointmentPaymentMethod;
  notes?: string;
};

export type BookAppointmentResult =
  | {
      ok: true;
      appointment_id: string;
      abacatepay_charge_id: string;
      payment_link: string;
      payment_method: AppointmentPaymentMethod;
      whatsapp_sent: boolean;
    }
  | {
      ok: false;
      status: 400 | 404 | 409 | 500 | 502;
      error: string;
    };

const TYPE_LABEL: Record<BookAppointmentInput['type'], string> = {
  primeira_consulta: "Primeira Consulta",
  retorno: "Consulta de Retorno",
  reagendamento: "Reagendamento",
};

export async function bookAppointmentForDoctor(
  input: BookAppointmentInput,
  supabase: SupabaseClient<Database>,
  admin: SupabaseClient<Database>,
): Promise<BookAppointmentResult> {
  const { patient_id, doctor_id, slot_id, type, amount, notes, paymentMethod = "pix" } = input;

  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, status: 400, error: "Informe um valor valido para a cobranca." };
  }
  if (paymentMethod === "card" && amount < 10) {
    return { ok: false, status: 400, error: "Cartao exige valor minimo de R$ 10,00." };
  }

  const { data: patient } = await supabase
    .from("patients")
    .select(`id, profiles!patients_profile_id_fkey (id, name, phone, cpf, user_id)`)
    .eq("id", patient_id)
    .single();

  if (!patient) {
    return { ok: false, status: 404, error: "Patient not found" };
  }

  const profile = Array.isArray(patient.profiles) ? patient.profiles[0] : patient.profiles;
  const patientName = profile?.name ?? "Paciente";
  const patientPhone = profile?.phone ?? null;
  const patientCpf = profile?.cpf ?? null;

  if (!patientCpf) {
    return {
      ok: false,
      status: 400,
      error: "Paciente sem CPF cadastrado. Peça para o paciente preencher o CPF no perfil.",
    };
  }

  let patientEmail = "";
  if (profile?.user_id) {
    const { data: authUser } = await admin.auth.admin.getUserById(profile.user_id);
    patientEmail = authUser?.user?.email ?? "";
  }
  if (!patientEmail) {
    return { ok: false, status: 500, error: "Patient email missing" };
  }

  const { data: claimedSlot, error: claimError } = await supabase
    .from("available_slots")
    .update({ is_available: false })
    .eq("id", slot_id).eq("is_available", true)
    .select("id, date, time").maybeSingle();

  if (claimError) {
    console.error("[book] slot claim error", claimError);
    return { ok: false, status: 500, error: "Failed to claim slot" };
  }
  if (!claimedSlot) {
    const { data: stillExists } = await supabase
      .from("available_slots")
      .select("id")
      .eq("id", slot_id)
      .maybeSingle();
    return {
      ok: false,
      status: stillExists ? 409 : 404,
      error: stillExists ? "Slot already booked" : "Slot not found",
    };
  }
  const slot = claimedSlot;

  const { data: appointment, error: apptError } = await supabase
    .from("appointments")
    .insert({
      patient_id, doctor_id, slot_id, type,
      status: "aguardando_pagamento",
      notes: notes ?? null,
    })
    .select("id").single();

  if (apptError || !appointment) {
    console.error("[book] insert error", apptError);
    await supabase.from("available_slots").update({ is_available: true }).eq("id", slot_id);
    return { ok: false, status: 500, error: "Failed to create appointment" };
  }

  // Master quota: incrementa contador SE o paciente é Master e está agendando
  // com seu assigned_doctor (consulta inclusa no plano). Best-effort, falha
  // silenciosamente — quota é lazy-reset por mês.
  try {
    const { data: patientTier } = await supabase
      .from("patients")
      .select("subscription_tier, assigned_doctor_id")
      .eq("id", patient_id)
      .maybeSingle();
    if (patientTier?.subscription_tier === "master" && patientTier?.assigned_doctor_id === doctor_id) {
      await incrementConsultationQuota(supabase, patient_id);
    }
  } catch (err) {
    console.error("[book] master quota increment failed", err);
  }

  const slotTime = slot.time.slice(0, 5);
  const chargeDescription = `${TYPE_LABEL[type]} — ${slot.date} às ${slotTime}`;
  const amountCents = Math.round(amount * 100);
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://apexy.app";
  const internalPaymentPath = `/pagar/${appointment.id}`;
  const internalPaymentUrl = `${baseUrl}${internalPaymentPath}`;

  let chargeId: string;
  let chargeUrl = internalPaymentPath;
  let pixBrCode: string | null = null;
  let pixBrCodeBase64: string | null = null;
  let providerCustomerId: string | null = null;
  try {
    const customer = {
        name: patientName,
        taxId: patientCpf,
        email: patientEmail,
        cellphone: patientPhone ?? "",
    };

    if (paymentMethod === "card") {
      const gatewayCustomer = await createCustomer({
        ...customer,
        metadata: {
          source: "doctor_agenda",
          appointment_id: appointment.id,
          doctor_id,
          patient_id,
        },
      });
      providerCustomerId = gatewayCustomer.id;

      const product = await createProduct({
        externalId: `appointment_${appointment.id}_${amountCents}`,
        name: TYPE_LABEL[type],
        priceCents: amountCents,
        description: chargeDescription,
      });

      const checkout = await createCheckout({
        items: [{ id: product.id, quantity: 1 }],
        externalId: appointment.id,
        customerId: gatewayCustomer.id,
        returnUrl: internalPaymentUrl,
        completionUrl: internalPaymentUrl,
        methods: ["CARD"],
        card: { maxInstallments: resolveCardInstallments(amountCents) },
        metadata: {
          source: "doctor_agenda",
          appointment_id: appointment.id,
          doctor_id,
          patient_id,
          payment_method: "card",
        },
      });

      chargeId = checkout.id;
      chargeUrl = checkout.url;
    } else {
      const charge = await createPixCharge({
        amount,
        description: chargeDescription,
        customer,
        externalId: appointment.id,
      });
      chargeId = charge.id;
      pixBrCode = charge.brCode;
      pixBrCodeBase64 = charge.brCodeBase64;
    }
  } catch (err) {
    console.error("[book] AbacatePay charge error", err);
    await supabase.from("appointments").delete().eq("id", appointment.id);
    await supabase.from("available_slots").update({ is_available: true }).eq("id", slot_id);
    return { ok: false, status: 502, error: "Failed to create AbacatePay charge" };
  }

  const { error: payErr } = await supabase.from("payments").insert({
    appointment_id: appointment.id,
    abacatepay_id: chargeId,
    abacatepay_link: chargeUrl,
    external_id: appointment.id,
    pix_brcode: pixBrCode,
    pix_brcode_base64: pixBrCodeBase64,
    amount,
    provider: "abacatepay",
    provider_payment_id: chargeId,
    provider_checkout_url: paymentMethod === "card" ? chargeUrl : null,
    provider_customer_id: providerCustomerId,
    provider_status: "pending",
    checkout_currency: "BRL",
    checkout_amount_cents: amountCents,
    status: "pending",
    payment_method: paymentMethod,
  });
  if (payErr) {
    console.error("[book] payments insert failed", payErr);
    await supabase.from("appointments").delete().eq("id", appointment.id);
    await supabase.from("available_slots").update({ is_available: true }).eq("id", slot_id);
    return { ok: false, status: 500, error: "Payment record failed" };
  }

  let whatsappSent = false;
  if (patientPhone) {
    const dateFormatted = new Date(`${slot.date}T12:00:00`).toLocaleDateString("pt-BR", {
      weekday: "long",
      day: "2-digit",
      month: "long",
    });

    const firstName = patientName.split(" ")[0];
    const paymentUrl = paymentMethod === "card" ? chargeUrl : internalPaymentUrl;
    const methodLabel = paymentMethod === "card" ? "cartao de credito" : "PIX";
    const paymentHint =
      paymentMethod === "card"
        ? "Voce pode escolher as parcelas disponiveis no checkout."
        : "O link vence em 3 dias.";
    const message = [
      `Olá, ${firstName}!`,
      ``,
      `Sua consulta foi agendada para *${dateFormatted}* às *${slotTime}*.`,
      ``,
      `Para confirmar, realize o pagamento via ${methodLabel} pelo link seguro:`,
      paymentUrl,
      ``,
      `${paymentHint} Qualquer dúvida, é só me chamar!`,
    ].join("\n");

    try {
      await sendText({ phone: patientPhone, message });
      whatsappSent = true;
    } catch (err) {
      console.warn("[book] WhatsApp send failed (non-fatal)", err);
    }
  }

  return {
    ok: true,
    appointment_id: appointment.id,
    abacatepay_charge_id: chargeId,
    payment_link: chargeUrl,
    payment_method: paymentMethod,
    whatsapp_sent: whatsappSent,
  };
}

function resolveCardInstallments(amountCents: number) {
  return Math.max(1, Math.min(6, Math.floor(amountCents / 1000)));
}
