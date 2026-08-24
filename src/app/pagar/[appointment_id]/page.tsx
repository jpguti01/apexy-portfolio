import { notFound, redirect } from "next/navigation";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { PixCheckout } from "./pix-checkout";

export const dynamic = "force-dynamic";

type Params = Promise<{ appointment_id: string }>;

export default async function PagarPage({ params }: { params: Params }) {
  const { appointment_id } = await params;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/pagar/${appointment_id}`);

  // Admin client porque webhook (que roda em outra request) atualiza payment.status,
  // e queremos sempre ler o estado mais recente sem depender de RLS.
  const admin = createAdminClient();

  const { data: appt } = await admin
    .from("appointments")
    .select(`
      id, status,
      patient_id,
      patients!appointments_patient_id_fkey ( profile_id, profiles!patients_profile_id_fkey ( user_id ) ),
      payments ( id, status, amount, payment_method, pix_brcode, pix_brcode_base64, abacatepay_id, abacatepay_link, provider_checkout_url )
    `)
    .eq("id", appointment_id)
    .maybeSingle();

  if (!appt) notFound();

  // Auth: só o paciente dono OU médico/admin podem ver
  const patient = Array.isArray(appt.patients) ? appt.patients[0] : appt.patients;
  const profile = Array.isArray(patient?.profiles) ? patient?.profiles[0] : patient?.profiles;
  const ownerUserId = profile?.user_id;

  const { data: viewerProfile } = await admin
    .from("profiles").select("role").eq("user_id", user.id).single();
  const isStaff = viewerProfile?.role === "doctor" || viewerProfile?.role === "admin";

  if (ownerUserId !== user.id && !isStaff) {
    redirect("/hoje");
  }

  const payment = Array.isArray(appt.payments) ? appt.payments[0] : appt.payments;
  if (!payment) notFound();

  return (
    <main className="min-h-screen bg-app-bg text-text-primary">
      <div className="max-w-md mx-auto px-4 py-10">
        <PixCheckout
          appointmentId={appointment_id}
          status={payment.status}
          amount={Number(payment.amount)}
          paymentMethod={payment.payment_method ?? "pix"}
          brCode={payment.pix_brcode ?? ""}
          brCodeBase64={payment.pix_brcode_base64 ?? ""}
          checkoutUrl={payment.provider_checkout_url ?? payment.abacatepay_link ?? null}
        />
      </div>
    </main>
  );
}
