import { notFound } from "next/navigation";
import { Sparkles, Calendar, Clock, Info } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getListedDoctorBySlug } from "@/lib/marketplace/queries";
import { BookingForm } from "./_components/booking-form";

export const dynamic = "force-dynamic";

type Params = Promise<{ slug: string; slot_id: string }>;

export default async function AgendarPage({ params }: { params: Params }) {
  const { slug, slot_id } = await params;
  const supabase = await createClient();
  const doctor = await getListedDoctorBySlug(supabase, slug);
  if (!doctor) notFound();

  const { data: slot } = await supabase
    .from("available_slots")
    .select("id, date, time, is_available, doctor_id")
    .eq("id", slot_id).maybeSingle();
  if (!slot || !slot.is_available || slot.doctor_id !== doctor.id) notFound();

  const { data: { user } } = await supabase.auth.getUser();
  const price = doctor.settings_price_primeira_consulta;
  const firstName = doctor.profile_name.split(" ")[0];

  const dateLabel = new Date(`${slot.date}T12:00:00`).toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  });

  return (
    <main className="min-h-screen bg-[var(--color-bg)] text-text-primary">
      <div className="max-w-md mx-auto px-4 py-10 space-y-5">
        <div className="text-center">
          <p className="text-[10px] uppercase tracking-widest font-syne font-bold text-brand-primary mb-1">
            Primeira consulta
          </p>
          <h1 className="font-syne text-2xl font-extrabold text-text-primary">
            Agendar com {firstName}
          </h1>
        </div>

        {/* Card resumo */}
        <div className="rounded-cardLg border border-[var(--color-border)] bg-[var(--color-bg2)] p-5 space-y-3">
          <div>
            <p className="text-[11px] uppercase tracking-wide text-text-muted font-syne font-bold">
              Especialista
            </p>
            <p className="text-base font-semibold text-text-primary mt-0.5">
              {doctor.profile_name}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[var(--color-hairline)]">
            <div>
              <p className="text-[10px] uppercase tracking-wide text-text-muted font-bold flex items-center gap-1">
                <Calendar size={10} /> Data
              </p>
              <p className="text-sm text-text-primary mt-1 capitalize">{dateLabel}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wide text-text-muted font-bold flex items-center gap-1">
                <Clock size={10} /> Horário
              </p>
              <p className="text-sm text-text-primary mt-1">{slot.time.slice(0, 5)}</p>
            </div>
          </div>
          {price && (
            <div className="pt-2 border-t border-[var(--color-hairline)]">
              <p className="text-[10px] uppercase tracking-wide text-text-muted font-bold">
                Valor
              </p>
              <p className="text-xl font-syne font-extrabold text-brand-primary mt-0.5">
                R$ {Number(price).toFixed(2).replace(".", ",")}
              </p>
            </div>
          )}
        </div>

        {/* O que esperar */}
        <div className="rounded-cardLg border border-brand-primary-soft-30 bg-brand-primary-soft-5 p-4">
          <p className="text-[10px] uppercase tracking-widest font-syne font-bold text-brand-primary flex items-center gap-1.5 mb-2">
            <Sparkles size={11} /> O que esperar
          </p>
          <p className="text-sm text-text-primary leading-relaxed">
            Essa primeira consulta é uma <strong>apresentação</strong> — você conhece o jeito
            do(a) especialista, entende como funcionam as consultas e alinha o objetivo.
          </p>
          <p className="text-xs text-text-muted leading-relaxed mt-2">
            Plano nutricional, plano de treino e acompanhamento contínuo fazem parte do{" "}
            <strong className="text-text-primary">plano Master</strong>, contratado em separado se você quiser
            seguir após essa primeira conversa.
          </p>
        </div>

        {/* Aviso anônimo */}
        {!user && (
          <div className="rounded-input border border-[var(--color-border)] bg-[var(--material-control)] px-3 py-2.5 flex items-start gap-2">
            <Info size={14} className="text-text-muted mt-0.5 flex-shrink-0" />
            <p className="text-xs text-text-muted leading-relaxed">
              Crie sua conta abaixo pra confirmar o agendamento. Já é cadastrado?{" "}
              <a
                href={`/login?next=/nutricionistas/${slug}/agendar/${slot_id}`}
                className="underline text-text-primary hover:text-brand-primary"
              >
                Entre aqui
              </a>
              .
            </p>
          </div>
        )}

        <BookingForm slotId={slot_id} isAuthed={!!user} />
      </div>
    </main>
  );
}
