import { type NextRequest, NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { requireRoleApi } from "@/lib/auth/require";
import { bookAppointmentForDoctor, type BookAppointmentInput } from "@/lib/appointments/book";

// POST /api/appointments
// Cria consulta + cobrança AbacatePay + envia link de pagamento via WhatsApp.
// Chamado pela interface do médico (SlotManager) ou pelo agente Nutri.
export async function POST(request: NextRequest) {
  const auth = await requireRoleApi(["doctor", "admin"]);
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.status === 401 ? "Não autorizado" : "Acesso negado" },
      { status: auth.status },
    );
  }

  let body: BookAppointmentInput;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { patient_id, doctor_id, slot_id, type, amount } = body;
  if (!patient_id || !doctor_id || !slot_id || !type || !amount) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const supabase = await createClient();
  const admin = createAdminClient();
  const result = await bookAppointmentForDoctor(body, supabase, admin);

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({
    appointment_id: result.appointment_id,
    abacatepay_charge_id: result.abacatepay_charge_id,
    payment_link: result.payment_link,
    payment_method: result.payment_method,
    whatsapp_sent: result.whatsapp_sent,
  });
}

// DELETE /api/appointments?id=<appointment_id>
// Cancela consulta + libera o slot. AbacatePay não tem endpoint de cancelamento;
// a cobrança expira sozinha após expiresIn.
export async function DELETE(request: NextRequest) {
  const auth = await requireRoleApi(["doctor", "admin"]);
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.status === 401 ? "Não autorizado" : "Acesso negado" },
      { status: auth.status },
    );
  }

  const appointmentId = request.nextUrl.searchParams.get("id");
  if (!appointmentId) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }

  const supabase = await createClient();

  const { data: appointment } = await supabase
    .from("appointments")
    .select(`id, slot_id`)
    .eq("id", appointmentId)
    .single();

  if (!appointment) {
    return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
  }

  await supabase
    .from("payments")
    .update({ status: "cancelled" })
    .eq("appointment_id", appointmentId);

  await supabase
    .from("appointments")
    .update({ status: "cancelled" })
    .eq("id", appointmentId);

  if (appointment.slot_id) {
    await supabase
      .from("available_slots")
      .update({ is_available: true })
      .eq("id", appointment.slot_id);
  }

  return NextResponse.json({ ok: true });
}
