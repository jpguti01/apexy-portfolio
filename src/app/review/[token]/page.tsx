import { notFound } from "next/navigation";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/server";
import { ReviewByTokenForm } from "@/components/marketplace/review-by-token-form";

export const dynamic = "force-dynamic";

interface ReviewPageData {
  appointmentId: string;
  doctorName: string;
  patientName: string;
  alreadyReviewed: boolean;
  expired: boolean;
}

async function loadByToken(token: string): Promise<ReviewPageData | null> {
  const admin = createAdminClient();
  const { data: appt } = await admin
    .from("appointments")
    .select(`
      id, status, review_request_expires_at,
      doctors!inner ( profiles!inner ( name ) ),
      patients!inner ( profiles!inner ( name ) )
    `)
    .eq("review_request_token", token)
    .maybeSingle();

  if (!appt) return null;

  const doctor = Array.isArray(appt.doctors) ? appt.doctors[0] : appt.doctors;
  const dprofile = doctor ? (Array.isArray(doctor.profiles) ? doctor.profiles[0] : doctor.profiles) : null;
  const patient = Array.isArray(appt.patients) ? appt.patients[0] : appt.patients;
  const pprofile = patient ? (Array.isArray(patient.profiles) ? patient.profiles[0] : patient.profiles) : null;

  const expires = appt.review_request_expires_at ? new Date(appt.review_request_expires_at) : null;
  const expired = expires ? expires.getTime() < Date.now() : false;

  const { data: existing } = await admin
    .from("doctor_reviews")
    .select("id")
    .eq("appointment_id", appt.id)
    .maybeSingle();

  return {
    appointmentId: appt.id,
    doctorName: dprofile?.name ?? "Profissional",
    patientName: pprofile?.name ?? "Paciente",
    alreadyReviewed: !!existing,
    expired,
  };
}

export default async function ReviewByTokenPage({
  params,
}: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  if (!/^[0-9a-f-]{36}$/i.test(token)) notFound();

  const data = await loadByToken(token);
  if (!data) notFound();

  return (
    <main className="min-h-screen bg-app-bg text-text-primary">
      <div className="max-w-md mx-auto px-4 py-12 space-y-6">
        <header className="text-center space-y-2">
          <h1 className="font-syne text-3xl font-extrabold">Apexy</h1>
          <p className="text-xs text-text-muted uppercase tracking-wider">Avaliação de consulta</p>
        </header>

        {data.expired ? (
          <div className="apex-card p-6 text-center space-y-3">
            <p className="text-sm font-semibold">Este link expirou</p>
            <p className="text-xs text-text-muted">
              Avaliações ficam abertas por 30 dias após a consulta. Se quiser comentar mesmo assim,
              entre em contato com o suporte.
            </p>
            <Link href="/" className="text-xs text-brand-primary underline">Voltar ao início</Link>
          </div>
        ) : data.alreadyReviewed ? (
          <div className="apex-card p-6 text-center space-y-3">
            <p className="text-sm font-semibold">Avaliação já enviada</p>
            <p className="text-xs text-text-muted">
              Você já avaliou esta consulta. Obrigado pelo feedback!
            </p>
            <Link href="/" className="text-xs text-brand-primary underline">Voltar ao início</Link>
          </div>
        ) : (
          <ReviewByTokenForm
            token={token}
            doctorName={data.doctorName}
            patientName={data.patientName}
          />
        )}
      </div>
    </main>
  );
}
