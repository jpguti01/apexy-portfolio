import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { ReviewForm } from "./review-form";

export const dynamic = "force-dynamic";

type Params = Promise<{ appointment_id: string }>;

export default async function AvaliarPage({ params }: { params: Params }) {
  const { appointment_id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/avaliar/${appointment_id}`);

  const admin = createAdminClient();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sbAny = admin as any;
  const { data: appt } = await sbAny
    .from("appointments")
    .select(`
      id, status,
      slot:available_slots(date, time),
      doctor:doctors(profile:profiles!doctors_profile_id_fkey(name)),
      patient:patients(profile:profiles!patients_profile_id_fkey(user_id))
    `)
    .eq("id", appointment_id)
    .maybeSingle();

  if (!appt) notFound();

  type ProfileShape = { user_id?: string; name?: string };
  type Wrapped = { profile: ProfileShape | ProfileShape[] | null };
  const patient = (Array.isArray(appt.patient) ? appt.patient[0] : appt.patient) as Wrapped | null;
  const patientProfile = patient?.profile && (Array.isArray(patient.profile) ? patient.profile[0] : patient.profile);
  if (!patientProfile?.user_id || patientProfile.user_id !== user.id) redirect("/hoje");

  if (appt.status !== "confirmed") redirect(`/consulta/${appointment_id}`);

  const slot = (Array.isArray(appt.slot) ? appt.slot[0] : appt.slot) as { date: string; time: string } | null;
  if (!slot || new Date(`${slot.date}T${slot.time}`).getTime() > Date.now()) {
    redirect(`/consulta/${appointment_id}`);
  }

  const doctor = (Array.isArray(appt.doctor) ? appt.doctor[0] : appt.doctor) as Wrapped | null;
  const doctorProfile = doctor?.profile && (Array.isArray(doctor.profile) ? doctor.profile[0] : doctor.profile);
  const doctorName = doctorProfile?.name ?? "Profissional";

  const { data: existing } = await admin
    .from("doctor_reviews")
    .select("id, stars, comment, created_at")
    .eq("appointment_id", appointment_id)
    .maybeSingle();

  const within30d = existing
    ? new Date(existing.created_at).getTime() > Date.now() - 30 * 86400_000
    : true;

  return (
    <div className="mx-auto max-w-md px-5 py-8 space-y-5">
      <Link href={`/consulta/${appointment_id}`} className="inline-flex items-center gap-2 text-xs text-text-muted hover:text-text-primary">
        <ArrowLeft size={14} /> Voltar
      </Link>
      <h1 className="font-syne text-2xl font-extrabold text-text-primary">
        {existing ? "Editar avaliação" : "Avaliar consulta"}
      </h1>
      {existing && !within30d ? (
        <p className="text-sm text-text-muted">
          Sua avaliação foi enviada há mais de 30 dias e não pode mais ser editada.
        </p>
      ) : (
        <ReviewForm
          appointmentId={appointment_id}
          doctorName={doctorName}
          initialReview={existing && within30d
            ? { id: existing.id, stars: existing.stars, comment: existing.comment }
            : null}
        />
      )}
    </div>
  );
}
