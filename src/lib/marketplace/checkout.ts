import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { getPricingRule } from "./pricing-rules";
import { formatBundleExternalId } from "./external-id";
import { createBoletoCharge, createPixCharge } from "@/lib/abacatepay/client";

interface CheckoutInput {
  patientId: string;
  doctorIds: string[];
  paymentMethod?: "pix" | "boleto";
}

interface PatientContact {
  name: string;
  cpf: string;
  email: string;
  phone: string;
}

interface CheckoutResult {
  subscriptionId: string;
  paymentMethod: "pix" | "boleto";
  pixCopyPaste: string | null;
  pixQrCode: string | null;
  boletoBarcode: string | null;
  boletoUrl: string | null;
  boletoDueDate: string | null;
  totalCents: number;
}

export async function createBundleCheckout(
  supabase: SupabaseClient<Database>,
  input: CheckoutInput,
  patient: PatientContact,
): Promise<CheckoutResult> {
  if (input.doctorIds.length === 0) throw new Error("checkout_empty");

  // 1) Pega doctors + preços
  const { data: doctors, error: doctorsErr } = await supabase
    .from("doctors")
    .select("id, specialty, monthly_price_cents, pricing_published_at")
    .in("id", input.doctorIds);
  if (doctorsErr || !doctors || doctors.length !== input.doctorIds.length) {
    throw new Error("doctors_missing");
  }

  for (const d of doctors) {
    if (!d.pricing_published_at || !d.monthly_price_cents) {
      throw new Error(`doctor_${d.id}_not_published`);
    }
  }

  // valida UNIQUE specialty (1 doctor por especialidade no carrinho)
  const specs = doctors.map((d) => d.specialty).filter(Boolean) as string[];
  if (new Set(specs).size !== specs.length) throw new Error("duplicate_specialty");

  // 2) Calcula split usando regra de cada specialty
  let totalApexFeeCents = 0;
  const perSpecialist: { doctorId: string; specialistCents: number; apexFeeCents: number }[] = [];
  for (const d of doctors) {
    if (!d.specialty) throw new Error(`doctor_${d.id}_no_specialty`);
    const rule = await getPricingRule(supabase, d.specialty);
    if (!rule) throw new Error(`no_rule_${d.specialty}`);
    const apexFee = Math.round(d.monthly_price_cents! * (Number(rule.platform_fee_pct) / 100));
    totalApexFeeCents += apexFee;
    perSpecialist.push({ doctorId: d.id, specialistCents: d.monthly_price_cents!, apexFeeCents: apexFee });
  }
  const subtotal = perSpecialist.reduce((acc, it) => acc + it.specialistCents, 0);
  const totalCents = subtotal + totalApexFeeCents;

  // 3) Cria subscription past_due
  const { data: sub, error: subErr } = await supabase
    .from("patient_subscriptions")
    .insert({ patient_id: input.patientId, status: "past_due", total_cents: totalCents })
    .select("id")
    .single();
  if (subErr || !sub) throw new Error("subscription_create_failed: " + (subErr?.message ?? ""));

  // 4) Cria assignments (started_at null até pagar)
  const assignmentRows = perSpecialist.map((p) => ({
    patient_id: input.patientId,
    doctor_id: p.doctorId,
    subscription_id: sub.id,
    tier: "pro" as const,
    monthly_specialist_amount_cents: p.specialistCents,
    monthly_apex_amount_cents: p.apexFeeCents,
  }));
  const { error: aErr } = await supabase.from("specialist_assignments").insert(assignmentRows);
  if (aErr) throw new Error("assignments_create_failed: " + aErr.message);

  // 5) Cria cobrança via AbacatePay (PIX ou boleto)
  const paymentMethod: "pix" | "boleto" = input.paymentMethod === "boleto" ? "boleto" : "pix";
  const externalId = formatBundleExternalId(sub.id, 1);
  const description = `Assinatura Apex — ${doctors.length} especialista${doctors.length > 1 ? "s" : ""}`;
  const customer = {
    name: patient.name,
    taxId: patient.cpf,
    email: patient.email,
    cellphone: patient.phone,
  };

  let chargeId: string;
  let chargeUrl: string;
  let chargeExpiresAt: string;
  let pixBrCode: string | null = null;
  let pixBrCodeBase64: string | null = null;
  let boletoBarcode: string | null = null;

  if (paymentMethod === "boleto") {
    const charge = await createBoletoCharge({
      amount: totalCents / 100,
      description,
      customer,
      externalId,
    });
    chargeId = charge.id;
    chargeUrl = charge.url;
    chargeExpiresAt = charge.expiresAt;
    boletoBarcode = charge.barCode;
  } else {
    const charge = await createPixCharge({
      amount: totalCents / 100,
      description,
      customer,
      externalId,
    });
    chargeId = charge.id;
    chargeUrl = charge.url;
    chargeExpiresAt = charge.expiresAt;
    pixBrCode = charge.brCode;
    pixBrCodeBase64 = charge.brCodeBase64;
  }

  // 6) Cria row em payments
  await supabase.from("payments").insert({
    subscription_id: sub.id,
    abacatepay_id: chargeId,
    abacatepay_link: chargeUrl,
    external_id: externalId,
    amount: totalCents,
    provider: "abacatepay",
    provider_payment_id: chargeId,
    provider_status: "pending",
    checkout_currency: "BRL",
    checkout_amount_cents: totalCents,
    status: "pending",
    payment_method: paymentMethod,
    ...(paymentMethod === "boleto"
      ? { boleto_url: chargeUrl, boleto_barcode: boletoBarcode, boleto_due_date: chargeExpiresAt }
      : { pix_brcode: pixBrCode, pix_brcode_base64: pixBrCodeBase64 }),
  });

  return {
    subscriptionId: sub.id,
    paymentMethod,
    pixCopyPaste: pixBrCode,
    pixQrCode: pixBrCodeBase64,
    boletoBarcode,
    boletoUrl: paymentMethod === "boleto" ? chargeUrl : null,
    boletoDueDate: paymentMethod === "boleto" ? chargeExpiresAt : null,
    totalCents,
  };
}
