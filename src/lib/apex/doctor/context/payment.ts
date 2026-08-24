import type { ApexUserContext, SupabaseAdminClient } from "../types";

export async function buildPaymentContext(
  paymentId: string,
  user: ApexUserContext,
  supabase: SupabaseAdminClient,
): Promise<string | null> {
  const { data: payment } = await supabase.from("payments")
    .select(`id, amount, status, paid_at, created_at, abacatepay_link, billing_period,
             appointments!payments_appointment_id_fkey (
               type, doctor_id,
               patients!appointments_patient_id_fkey (
                 id, profiles!patients_profile_id_fkey (name, phone)
               )
             )`)
    .eq("id", paymentId).single();

  if (!payment) return null;

  const appt = Array.isArray(payment.appointments) ? payment.appointments[0] : payment.appointments;
  if (user.role === "doctor" && user.doctorId && appt?.doctor_id !== user.doctorId) return null;

  const { count: cobrancasEnviadas } = await supabase
    .from("apex_audit")
    .select("*", { count: "exact", head: true })
    .eq("entity_type", "payment")
    .eq("entity_id", paymentId)
    .eq("tool_name", "enviar_cobranca_whatsapp");

  const patient = appt ? (Array.isArray(appt.patients) ? appt.patients[0] : appt.patients) : null;
  const prof = patient ? (Array.isArray(patient.profiles) ? patient.profiles[0] : patient.profiles) : null;
  const patientName = (prof as { name?: string } | null)?.name ?? "Paciente";
  const phone = (prof as { phone?: string } | null)?.phone ?? "(sem telefone)";
  const ageDays = Math.floor((Date.now() - new Date(payment.created_at).getTime()) / 86_400_000);
  const valor = (payment.amount / 100).toFixed(2);

  const lines: string[] = [
    `# Contexto do pagamento`,
    `- ID: ${paymentId}`,
    `- Paciente: ${patientName} (telefone: ${phone})`,
    `- Tipo: ${appt?.type ?? "-"}`,
    `- Valor: R$ ${valor}`,
    `- Status: ${payment.status}`,
    `- Criado: ${ageDays} dias atrás`,
    payment.paid_at ? `- Pago em: ${payment.paid_at}` : "- Não pago",
    payment.abacatepay_link ? `- Link AbacatePay: ${payment.abacatepay_link}` : "",
    `- Cobranças WhatsApp enviadas: ${cobrancasEnviadas ?? 0}`,
  ];
  return lines.filter(Boolean).join("\n");
}
