import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { CalendarClock, ArrowLeft, MapPin, Stethoscope, FileText } from "lucide-react";
import { ConsultaActions } from "./consulta-actions";
import { StarRatingDisplay } from "@/components/marketplace/star-rating";

export const dynamic = "force-dynamic";

type Params = Promise<{ appointment_id: string }>;

const TYPE_LABEL: Record<string, string> = {
  primeira_consulta: "Primeira consulta",
  retorno: "Consulta de retorno",
  reagendamento: "Reagendamento",
};

const STATUS_LABEL: Record<string, string> = {
  confirmed: "Confirmada",
  aguardando_pagamento: "Aguardando pagamento",
  pre_reservado: "Pré-reservada",
  cancelled: "Cancelada",
};

const STATUS_STYLE: Record<string, string> = {
  confirmed: "border-brand-primary/30 bg-brand-primary/10 text-brand-primary",
  aguardando_pagamento: "border-brand-orange/30 bg-brand-orange/10 text-brand-orange",
  pre_reservado: "border-[var(--color-border)] bg-[var(--material-control)] text-text-muted",
  cancelled: "border-red-500/30 bg-red-500/10 text-red-400",
};

const SPECIALTY_LABEL: Record<string, string> = {
  nutricionista: "Nutricionista",
  personal_trainer: "Personal Trainer",
  medico: "Médico",
  psicologo: "Psicólogo",
  fisioterapeuta: "Fisioterapeuta",
};

export default async function ConsultaPage({ params }: { params: Params }) {
  const { appointment_id } = await params;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/consulta/${appointment_id}`);

  const { data: appt } = await supabase
    .from("appointments")
    .select(`
      id, type, status, notes, created_at,
      slot:available_slots ( date, time, duration_min ),
      doctor:doctors (
        specialty, public_consultation_mode, public_city, public_slug,
        profile:profiles!doctors_profile_id_fkey ( name, phone, avatar_url, bio )
      ),
      patient:patients (
        profile:profiles!patients_profile_id_fkey ( user_id )
      ),
      payments ( id, status, amount, abacatepay_link )
    `)
    .eq("id", appointment_id)
    .maybeSingle();

  if (!appt) notFound();

  // Auth: paciente dono OU staff
  const patient = Array.isArray(appt.patient) ? appt.patient[0] : appt.patient;
  const patientProfile = Array.isArray(patient?.profile) ? patient?.profile[0] : patient?.profile;
  const isOwner = patientProfile?.user_id === user.id;

  const { data: viewerProfile } = await supabase
    .from("profiles").select("role").eq("user_id", user.id).single();
  const isStaff = viewerProfile?.role === "doctor" || viewerProfile?.role === "admin";

  if (!isOwner && !isStaff) redirect("/hoje");

  const slot = Array.isArray(appt.slot) ? appt.slot[0] : appt.slot;
  const doctor = Array.isArray(appt.doctor) ? appt.doctor[0] : appt.doctor;
  const docProfile = Array.isArray(doctor?.profile) ? doctor?.profile[0] : doctor?.profile;
  const payment = Array.isArray(appt.payments) ? appt.payments[0] : appt.payments;

  const slotPassed = slot
    ? new Date(`${slot.date}T${slot.time}`).getTime() <= Date.now()
    : false;
  const { data: existingReview } = await supabase
    .from("doctor_reviews")
    .select("id, stars, comment, created_at")
    .eq("appointment_id", appointment_id)
    .maybeSingle();
  const reviewWithin30d = existingReview
    ? new Date(existingReview.created_at).getTime() > Date.now() - 30 * 86400_000
    : false;

  const dateLabel = slot
    ? new Date(`${slot.date}T12:00:00`).toLocaleDateString("pt-BR", {
        weekday: "long",
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    : "—";
  const timeLabel = slot ? slot.time.slice(0, 5) : "—";

  const consultationModeLabel: Record<string, string> = {
    online: "Online (videochamada)",
    presencial: "Presencial",
    ambos: "Online ou presencial",
  };

  return (
    <div className="mx-auto max-w-[680px] space-y-5 px-5 pb-40 pt-8 md:pb-12 md:pt-10">
      <Link
        href="/especialistas#consultas"
        className="inline-flex items-center gap-2 text-xs text-text-muted hover:text-text-primary"
      >
        <ArrowLeft size={14} />
        Voltar
      </Link>

      <div className="space-y-1">
        <p className="label-caps text-text-muted">Detalhes da consulta</p>
        <h1 className="font-syne text-2xl font-extrabold text-text-primary">
          {TYPE_LABEL[appt.type] ?? appt.type}
        </h1>
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-syne text-[10px] font-bold uppercase tracking-[0.1em] ${STATUS_STYLE[appt.status] ?? STATUS_STYLE.pre_reservado}`}
        >
          {STATUS_LABEL[appt.status] ?? appt.status}
        </span>
      </div>

      <section className="apex-card space-y-4 p-5">
        <div className="flex items-start gap-3">
          <div className="apex-icon-tile flex-shrink-0">
            <CalendarClock size={18} className="text-brand-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="label-caps text-text-muted">Data e horário</p>
            <p className="mt-1 font-syne text-base font-semibold capitalize text-text-primary">
              {dateLabel}
            </p>
            <p className="text-sm text-text-muted">
              às {timeLabel}
              {slot?.duration_min ? ` · duração ${slot.duration_min}min` : ""}
            </p>
          </div>
        </div>
      </section>

      <section className="apex-card space-y-4 p-5">
        {doctor?.public_slug ? (
          <Link href={`/nutricionistas/${doctor.public_slug}`} className="flex items-start gap-3 hover:opacity-80 transition-opacity">
            {docProfile?.avatar_url ? (

              <img
                src={docProfile.avatar_url}
                alt={docProfile.name}
                className="h-12 w-12 flex-shrink-0 rounded-full object-cover"
              />
            ) : (
              <div className="apex-icon-tile flex-shrink-0">
                <Stethoscope size={18} className="text-brand-primary" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="label-caps text-text-muted">Profissional</p>
              <p className="mt-1 font-syne text-base font-semibold text-text-primary">
                {docProfile?.name ?? "Profissional"}
              </p>
              <p className="text-sm text-text-muted">
                {SPECIALTY_LABEL[doctor?.specialty ?? ""] ?? doctor?.specialty ?? "—"}
              </p>
              {docProfile?.bio && (
                <p className="mt-2 text-[11.5px] leading-snug text-text-muted">{docProfile.bio}</p>
              )}
              <p className="mt-2 text-[10px] text-brand-primary underline">Ver perfil completo</p>
            </div>
          </Link>
        ) : (
          <div className="flex items-start gap-3">
            {docProfile?.avatar_url ? (

              <img
                src={docProfile.avatar_url}
                alt={docProfile.name}
                className="h-12 w-12 flex-shrink-0 rounded-full object-cover"
              />
            ) : (
              <div className="apex-icon-tile flex-shrink-0">
                <Stethoscope size={18} className="text-brand-primary" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="label-caps text-text-muted">Profissional</p>
              <p className="mt-1 font-syne text-base font-semibold text-text-primary">
                {docProfile?.name ?? "Profissional"}
              </p>
              <p className="text-sm text-text-muted">
                {SPECIALTY_LABEL[doctor?.specialty ?? ""] ?? doctor?.specialty ?? "—"}
              </p>
              {docProfile?.bio && (
                <p className="mt-2 text-[11.5px] leading-snug text-text-muted">{docProfile.bio}</p>
              )}
            </div>
          </div>
        )}

        {(doctor?.public_consultation_mode || doctor?.public_city) && (
          <div className="flex items-start gap-3 border-t border-[var(--color-border)] pt-3">
            <div className="apex-icon-tile flex-shrink-0">
              <MapPin size={16} className="text-text-muted" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="label-caps text-text-muted">Modalidade</p>
              <p className="mt-1 text-sm text-text-primary">
                {consultationModeLabel[doctor.public_consultation_mode ?? ""] ?? "Online"}
                {doctor.public_city ? ` · ${doctor.public_city}` : ""}
              </p>
            </div>
          </div>
        )}
      </section>

      {appt.notes && (
        <section className="apex-card space-y-2 p-5">
          <div className="flex items-start gap-3">
            <div className="apex-icon-tile flex-shrink-0">
              <FileText size={16} className="text-text-muted" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="label-caps text-text-muted">Observações</p>
              <p className="mt-1 text-sm text-text-primary">{appt.notes}</p>
            </div>
          </div>
        </section>
      )}

      {payment && (
        <section className="apex-card space-y-3 p-5">
          <p className="label-caps text-text-muted">Pagamento</p>
          <div className="flex items-baseline justify-between">
            <p className="font-syne text-xl font-extrabold text-text-primary">
              R$ {Number(payment.amount).toFixed(2).replace(".", ",")}
            </p>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-syne text-[10px] font-bold uppercase tracking-[0.1em] ${
                payment.status === "paid"
                  ? "border-brand-primary/30 bg-brand-primary/10 text-brand-primary"
                  : payment.status === "pending"
                  ? "border-brand-orange/30 bg-brand-orange/10 text-brand-orange"
                  : "border-red-500/30 bg-red-500/10 text-red-400"
              }`}
            >
              {payment.status === "paid"
                ? "Pago"
                : payment.status === "pending"
                ? "Pendente"
                : payment.status === "overdue"
                ? "Vencido"
                : "Cancelado"}
            </span>
          </div>
          {payment.status === "pending" && (
            <Link
              href={`/pagar/${appt.id}`}
              className="block w-full rounded-input bg-gradient-to-r from-[#d4f56a] to-[#9cc84a] px-4 py-3 text-center text-sm font-medium text-app-bg"
            >
              Pagar agora
            </Link>
          )}
        </section>
      )}

      {appt.status === "confirmed" && slotPassed && isOwner && (
        <section className="apex-card p-5 space-y-3">
          <p className="label-caps text-text-muted">Avaliação</p>
          {existingReview ? (
            <>
              <div className="flex items-center gap-2">
                <StarRatingDisplay value={existingReview.stars} />
                {reviewWithin30d && (
                  <Link href={`/avaliar/${appt.id}`} className="ml-auto text-xs text-brand-primary underline">
                    Editar
                  </Link>
                )}
              </div>
              {existingReview.comment && (
                <p className="text-sm text-text-muted whitespace-pre-line">{existingReview.comment}</p>
              )}
            </>
          ) : (
            <>
              <p className="text-sm text-text-primary">Como foi sua consulta?</p>
              <Link
                href={`/avaliar/${appt.id}`}
                className="block w-full rounded-input bg-gradient-to-r from-[#d4f56a] to-[#9cc84a] px-4 py-3 text-center text-sm font-medium text-app-bg"
              >
                Avaliar consulta
              </Link>
            </>
          )}
        </section>
      )}

      <ConsultaActions
        appointmentId={appt.id}
        status={appt.status}
        canCancel={isOwner && appt.status !== "cancelled"}
      />
    </div>
  );
}
