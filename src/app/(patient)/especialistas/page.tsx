import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Clock,
  ExternalLink,
  Search,
  Sparkles,
} from "lucide-react";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { getSpecialistContext } from "@/lib/specialist/data";
import { SpecialistPanel } from "@/components/patient/specialist";
import {
  searchListedDoctors,
  type ListedDoctorsFilters,
  type SortOption,
} from "@/lib/marketplace/queries";
import type { Tier as TrustTier } from "@/lib/trust/types";
import { DoctorCard } from "@/app/nutricionistas/_components/doctor-card";
import { ListFilters } from "@/app/nutricionistas/_components/list-filters";
import { SortDropdown } from "@/app/nutricionistas/_components/sort-dropdown";
import { Pagination } from "@/app/nutricionistas/_components/pagination";
import { EmptyState } from "@/app/nutricionistas/_components/empty-state";

export const dynamic = "force-dynamic";

const VALID_SPECIALTIES = [
  "nutricionista",
  "personal_trainer",
  "medico",
  "psicologo",
  "fisioterapeuta",
] as const;
const VALID_SORTS: readonly SortOption[] = [
  "relevance",
  "top_rated",
  "newest",
  "cheapest",
];

type SearchParams = Promise<{
  q?: string;
  city?: string;
  mode?: "online" | "presencial";
  especialidade?: string;
  sort?: string;
  priceMax?: string;
  yearsMin?: string;
  topNutri?: string;
  page?: string;
}>;

type Appointment = {
  id: string;
  status: string;
  type: string;
  slotDate: string;
  slotTime: string;
  durationMin: number;
  doctorName: string;
  doctorId: string;
  doctorSlug: string | null;
  doctorSpecialty: string | null;
  doctorCrn: string | null;
  doctorAvatarUrl: string | null;
  doctorTagline: string | null;
  paymentStatus: string | null;
  paymentAmount: number | null;
};

type PatientSpecialist = {
  id: string;
  name: string;
  slug: string | null;
  specialty: string | null;
  crn: string | null;
  avatarUrl: string | null;
  tagline: string | null;
  consultationCount: number;
  nextAppointment: Appointment | null;
  isPrimary: boolean;
};

const STATUS_LABEL: Record<
  string,
  { label: string; tone: "success" | "warn" | "danger" | "neutral" }
> = {
  confirmed: { label: "Confirmada", tone: "success" },
  aguardando_pagamento: { label: "Aguardando pagamento", tone: "warn" },
  cancelled: { label: "Cancelada", tone: "danger" },
  pre_reservado: { label: "Pré-reservada", tone: "neutral" },
  completed: { label: "Realizada", tone: "success" },
};

const TYPE_LABEL: Record<string, string> = {
  primeira_consulta: "Primeira consulta",
  retorno: "Retorno",
  reagendamento: "Reagendamento",
};

function parseFilters(sp: Awaited<SearchParams>): ListedDoctorsFilters {
  const specialty = (VALID_SPECIALTIES as readonly string[]).includes(
    sp.especialidade ?? "",
  )
    ? (sp.especialidade as (typeof VALID_SPECIALTIES)[number])
    : undefined;
  const sort = (VALID_SORTS as readonly string[]).includes(sp.sort ?? "")
    ? (sp.sort as SortOption)
    : undefined;
  const priceMax = sp.priceMax ? Number.parseInt(sp.priceMax, 10) : Number.NaN;
  const yearsMin = sp.yearsMin ? Number.parseInt(sp.yearsMin, 10) : Number.NaN;
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);

  return {
    specialty,
    city: sp.city,
    mode: sp.mode,
    q: sp.q,
    priceMaxCents:
      Number.isFinite(priceMax) && priceMax > 0 ? priceMax * 100 : undefined,
    yearsMin:
      Number.isFinite(yearsMin) && yearsMin >= 0 ? yearsMin : undefined,
    topNutriOnly: sp.topNutri === "1",
    sort,
    page,
    pageSize: 8,
  };
}

export default async function SpecialistsHubPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  const filters = parseFilters(sp);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/especialistas");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .eq("user_id", user.id)
    .single();
  if (!profile) redirect("/login");

  const { data: patient } = await supabase
    .from("patients")
    .select("id, subscription_tier, assigned_doctor_id")
    .eq("profile_id", profile.id)
    .maybeSingle();
  if (!patient) redirect("/onboarding");

  const [specialistContext, appointmentsResult, doctorsResult] = await Promise.all([
    patient.assigned_doctor_id
      ? getSpecialistContext(supabase, patient.id)
      : Promise.resolve(null),
    supabase
      .from("appointments")
      .select(`
        id, status, type,
        available_slots(date, time, duration_min),
        doctors(
          id, specialty, crn, public_slug,
          profiles!doctors_profile_id_fkey(name, avatar_url),
          doctor_settings(tagline, photo_url)
        ),
        payments(status, amount)
      `)
      .eq("patient_id", patient.id)
      .order("created_at", { ascending: false })
      .limit(50),
    searchListedDoctors(supabase, filters),
  ]);

  const appointmentDoctorIds = Array.from(
    new Set(
      (appointmentsResult.data ?? [])
        .map((row) => {
          const doctor = Array.isArray(row.doctors) ? row.doctors[0] : row.doctors;
          return doctor?.id ?? null;
        })
        .filter((id): id is string => Boolean(id)),
    ),
  );
  const { data: resolvedDoctors } = appointmentDoctorIds.length
    ? await createAdminClient()
        .from("doctors")
        .select(`
          id, specialty, crn, public_slug,
          profiles:profile_id(name, avatar_url),
          doctor_settings(tagline, photo_url)
        `)
        .in("id", appointmentDoctorIds)
    : { data: [] };
  const resolvedDoctorsById = new Map(
    (resolvedDoctors ?? []).map((doctor) => [doctor.id, doctor]),
  );

  const appointments: Appointment[] = (appointmentsResult.data ?? [])
    .map((row) => {
      const slot = Array.isArray(row.available_slots)
        ? row.available_slots[0]
        : row.available_slots;
      const doctor = Array.isArray(row.doctors) ? row.doctors[0] : row.doctors;
      const resolvedDoctor = doctor?.id ? resolvedDoctorsById.get(doctor.id) : null;
      const doctorProfile =
        doctor?.profiles &&
        (Array.isArray(doctor.profiles) ? doctor.profiles[0] : doctor.profiles);
      const resolvedProfile =
        resolvedDoctor?.profiles &&
        (Array.isArray(resolvedDoctor.profiles)
          ? resolvedDoctor.profiles[0]
          : resolvedDoctor.profiles);
      const doctorSettings =
        doctor?.doctor_settings &&
        (Array.isArray(doctor.doctor_settings)
          ? doctor.doctor_settings[0]
          : doctor.doctor_settings);
      const resolvedSettings =
        resolvedDoctor?.doctor_settings &&
        (Array.isArray(resolvedDoctor.doctor_settings)
          ? resolvedDoctor.doctor_settings[0]
          : resolvedDoctor.doctor_settings);
      const payment = Array.isArray(row.payments) ? row.payments[0] : row.payments;
      return {
        id: row.id,
        status: row.status,
        type: row.type,
        slotDate: slot?.date ?? "",
        slotTime: slot?.time ?? "",
        durationMin: slot?.duration_min ?? 60,
        doctorName: doctorProfile?.name ?? resolvedProfile?.name ?? "Especialista",
        doctorId: doctor?.id ?? "",
        doctorSlug: doctor?.public_slug ?? resolvedDoctor?.public_slug ?? null,
        doctorSpecialty: doctor?.specialty ?? resolvedDoctor?.specialty ?? null,
        doctorCrn: doctor?.crn ?? resolvedDoctor?.crn ?? null,
        doctorAvatarUrl:
          doctorSettings?.photo_url ??
          doctorProfile?.avatar_url ??
          resolvedSettings?.photo_url ??
          resolvedProfile?.avatar_url ??
          null,
        doctorTagline: doctorSettings?.tagline ?? resolvedSettings?.tagline ?? null,
        paymentStatus: payment?.status ?? null,
        paymentAmount: payment ? Number(payment.amount) : null,
      };
    })
    .filter((appointment) => appointment.slotDate && appointment.doctorId);

  const now = Date.now();
  const upcoming = appointments
    .filter(
      (appointment) =>
        appointment.status !== "cancelled" &&
        new Date(`${appointment.slotDate}T${appointment.slotTime}`).getTime() >= now,
    )
    .sort(
      (a, b) =>
        new Date(`${a.slotDate}T${a.slotTime}`).getTime() -
        new Date(`${b.slotDate}T${b.slotTime}`).getTime(),
    );
  const history = appointments.filter(
    (appointment) =>
      appointment.status === "cancelled" ||
      new Date(`${appointment.slotDate}T${appointment.slotTime}`).getTime() < now,
  );

  const specialistsById = new Map<string, PatientSpecialist>();
  for (const appointment of appointments) {
    const current = specialistsById.get(appointment.doctorId);
    const isFuture =
      appointment.status !== "cancelled" &&
      new Date(`${appointment.slotDate}T${appointment.slotTime}`).getTime() >= now;
    const nextAppointment =
      isFuture &&
      (!current?.nextAppointment ||
        new Date(`${appointment.slotDate}T${appointment.slotTime}`).getTime() <
          new Date(
            `${current.nextAppointment.slotDate}T${current.nextAppointment.slotTime}`,
          ).getTime())
        ? appointment
        : current?.nextAppointment ?? null;

    specialistsById.set(appointment.doctorId, {
      id: appointment.doctorId,
      name: appointment.doctorName,
      slug: appointment.doctorSlug,
      specialty: appointment.doctorSpecialty,
      crn: appointment.doctorCrn,
      avatarUrl: appointment.doctorAvatarUrl,
      tagline: appointment.doctorTagline,
      consultationCount: (current?.consultationCount ?? 0) + 1,
      nextAppointment,
      isPrimary: patient.assigned_doctor_id === appointment.doctorId,
    });
  }

  if (specialistContext) {
    const current = specialistsById.get(specialistContext.doctor.id);
    specialistsById.set(specialistContext.doctor.id, {
      id: specialistContext.doctor.id,
      name: specialistContext.doctor.name,
      slug: specialistContext.doctor.publicSlug,
      specialty: specialistContext.doctor.specialty,
      crn: specialistContext.doctor.crn,
      avatarUrl: specialistContext.doctor.avatarUrl,
      tagline: specialistContext.doctor.tagline,
      consultationCount: current?.consultationCount ?? 0,
      nextAppointment: current?.nextAppointment ?? null,
      isPrimary: true,
    });
  }

  const patientSpecialists = Array.from(specialistsById.values()).sort(
    (a, b) =>
      Number(b.isPrimary) - Number(a.isPrimary) ||
      Number(Boolean(b.nextAppointment)) - Number(Boolean(a.nextAppointment)) ||
      a.name.localeCompare(b.name, "pt-BR"),
  );

  const isMaster = patient.subscription_tier === "master";
  const bookingHref =
    specialistContext && isMaster ? "/agendar" : "/especialistas#encontrar";
  const hasFilters = Boolean(
    filters.specialty ||
      filters.city ||
      filters.mode ||
      filters.q ||
      filters.priceMaxCents ||
      filters.yearsMin ||
      filters.topNutriOnly,
  );

  return (
    <div
      data-design="2.0"
      className="mx-auto max-w-6xl space-y-10 px-4 pb-36 pt-8 md:px-6 md:pb-16 md:pt-10"
    >
      <header className="space-y-5">
        <div>
          <p className="inline-flex items-center gap-2 text-[10px] font-bold uppercase text-brand-primary">
            <Sparkles size={12} />
            Cuidado humano
          </p>
          <h1 className="mt-2 font-syne text-3xl font-extrabold text-text-primary md:text-4xl">
            Meus Especialistas
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-text-muted">
            Profissionais que cuidam de você, consultas e novas contratações em um
            único lugar.
          </p>
        </div>

        <nav
          aria-label="Seções de especialistas"
          className="flex gap-1 overflow-x-auto border-b border-[var(--color-border)] pb-2"
        >
          <HubLink href="#especialista" label="Especialista principal" />
          <HubLink href="#meus-profissionais" label="Meus profissionais" />
          <HubLink href="#consultas" label="Consultas" />
          <HubLink href="#encontrar" label="Contratar" />
        </nav>
      </header>

      <section id="especialista" className="scroll-mt-6 space-y-4">
        <SectionHeading
          title={specialistContext ? "Seu especialista principal" : "Comece por aqui"}
          description={
            specialistContext
              ? "Acompanhamento, revisão do plano, consulta inclusa e contato direto."
              : "Escolha um profissional verificado e agende sua primeira consulta."
          }
        />

        {specialistContext ? (
          <div className="grid items-start gap-4 lg:grid-cols-[1.15fr_0.85fr]">
            <SpecialistPanel
              context={specialistContext}
              variant={isMaster ? "hero" : "full"}
            />
            <NextStepPanel
              nextAppointment={upcoming[0] ?? null}
              bookingHref={bookingHref}
              specialistName={specialistContext.doctor.name}
            />
          </div>
        ) : (
          <div className="flex flex-col gap-5 border-y border-[var(--color-border)] py-7 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl">
              <p className="font-syne text-xl font-extrabold text-text-primary">
                Encontre o profissional certo para o seu momento
              </p>
              <p className="mt-2 text-sm text-text-muted">
                Compare especialidade, experiência, modalidade e valor. Você
                contrata diretamente o profissional que vai atender você.
              </p>
            </div>
            <Link
              href="#encontrar"
              className="inline-flex h-11 flex-shrink-0 items-center justify-center gap-2 rounded-card bg-brand-primary px-5 font-syne text-xs font-bold text-app-bg"
            >
              <Search size={15} />
              Encontrar especialista
            </Link>
          </div>
        )}
      </section>

      <section id="meus-profissionais" className="scroll-mt-6 space-y-5">
        <SectionHeading
          title="Profissionais que atendem você"
          description="Especialistas com vínculo ativo ou histórico de consultas na sua jornada."
        />

        {patientSpecialists.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2">
            {patientSpecialists.map((specialist) => (
              <PatientSpecialistCard key={specialist.id} specialist={specialist} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-4 border-y border-[var(--color-border)] py-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-syne text-sm font-bold text-text-primary">
                Você ainda não contratou um especialista
              </p>
              <p className="mt-1 text-xs text-text-muted">
                Ao agendar sua primeira consulta, o profissional passa a aparecer aqui.
              </p>
            </div>
            <Link
              href="#encontrar"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-card bg-brand-primary px-4 font-syne text-xs font-bold text-app-bg"
            >
              <Search size={14} />
              Explorar profissionais
            </Link>
          </div>
        )}
      </section>

      <section id="consultas" className="scroll-mt-6 space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            title="Consultas"
            description="Próximas, pagamentos pendentes e histórico do seu cuidado."
          />
          <Link
            href={bookingHref}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-card border border-brand-primary/30 bg-brand-primary/10 px-4 font-syne text-xs font-bold text-brand-primary"
          >
            <CalendarClock size={14} />
            {specialistContext && isMaster ? "Agendar consulta" : "Nova consulta"}
          </Link>
        </div>

        {upcoming.length > 0 ? (
          <div className="grid gap-3 lg:grid-cols-2">
            {upcoming.map((appointment) => (
              <AppointmentCard key={appointment.id} appointment={appointment} />
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-4 border-y border-[var(--color-border)] py-6">
            <div className="grid size-11 flex-shrink-0 place-items-center rounded-card bg-[var(--material-control)] text-text-muted">
              <CalendarClock size={19} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-syne text-sm font-bold text-text-primary">
                Nenhuma consulta agendada
              </p>
              <p className="mt-1 text-xs text-text-muted">
                {specialistContext
                  ? `Escolha um horário com ${preferredName(specialistContext.doctor.name)}.`
                  : "Encontre um profissional e marque sua primeira consulta."}
              </p>
            </div>
            <Link href={bookingHref} aria-label="Agendar consulta">
              <ArrowRight size={18} className="text-brand-primary" />
            </Link>
          </div>
        )}

        {history.length > 0 && (
          <details className="group border-t border-[var(--color-border)] pt-4">
            <summary className="flex cursor-pointer list-none items-center justify-between py-2 font-syne text-sm font-bold text-text-primary">
              Histórico
              <span className="text-xs font-normal text-text-muted">
                {history.length} consulta{history.length > 1 ? "s" : ""}
              </span>
            </summary>
            <div className="mt-3 grid gap-3 lg:grid-cols-2">
              {history.map((appointment) => (
                <AppointmentCard key={appointment.id} appointment={appointment} />
              ))}
            </div>
          </details>
        )}
      </section>

      <section id="encontrar" className="scroll-mt-6 space-y-5">
        <SectionHeading
          title={patientSpecialists.length > 0 ? "Contratar outro especialista" : "Encontre seu especialista"}
          description="Escolha qualquer especialidade disponível, consulte o perfil e contrate com agendamento e pagamento seguros."
        />

        <Suspense fallback={null}>
          <ListFilters />
        </Suspense>

        {doctorsResult.items.length > 0 && (
          <div className="flex items-center justify-between text-xs text-text-muted">
            <span>
              {doctorsResult.total}{" "}
              {doctorsResult.total === 1 ? "profissional" : "profissionais"}
            </span>
            <Suspense fallback={null}>
              <SortDropdown />
            </Suspense>
          </div>
        )}

        {doctorsResult.items.length === 0 ? (
          <EmptyState hasFilters={hasFilters} resetHref="/especialistas#encontrar" />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {doctorsResult.items.map((doctor) => (
                <DoctorCard
                  key={doctor.id}
                  doctor={doctor}
                  trustTier={(doctor.trust_tier as TrustTier) ?? "unranked"}
                />
              ))}
            </div>
            <Suspense fallback={null}>
              <Pagination
                page={doctorsResult.page}
                totalPages={doctorsResult.totalPages}
              />
            </Suspense>
          </>
        )}
      </section>

    </div>
  );
}

function HubLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="whitespace-nowrap rounded-card px-3 py-2 font-syne text-xs font-bold text-text-muted transition-colors hover:bg-[var(--material-control)] hover:text-text-primary"
    >
      {label}
    </Link>
  );
}

function SectionHeading({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div>
      <h2 className="font-syne text-xl font-extrabold text-text-primary">{title}</h2>
      <p className="mt-1 text-sm text-text-muted">{description}</p>
    </div>
  );
}

function NextStepPanel({
  nextAppointment,
  bookingHref,
  specialistName,
}: {
  nextAppointment: Appointment | null;
  bookingHref: string;
  specialistName: string;
}) {
  if (nextAppointment) {
    return (
      <Link
        href={`/consulta/${nextAppointment.id}`}
        className="block border-l-2 border-brand-primary py-2 pl-5"
      >
        <p className="text-[10px] font-bold uppercase text-brand-primary">
          Próxima consulta
        </p>
        <p className="mt-2 font-syne text-xl font-extrabold text-text-primary">
          {formatDate(nextAppointment.slotDate)}
        </p>
        <p className="mt-1 text-sm text-text-muted">
          {nextAppointment.slotTime.slice(0, 5)} · {nextAppointment.durationMin} min
        </p>
        <p className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-text-primary">
          Ver detalhes <ArrowRight size={13} />
        </p>
      </Link>
    );
  }

  return (
    <div className="border-l-2 border-[var(--color-border)] py-2 pl-5">
      <p className="text-[10px] font-bold uppercase text-text-muted">Próximo passo</p>
      <p className="mt-2 font-syne text-lg font-extrabold text-text-primary">
        Agendar com {preferredName(specialistName)}
      </p>
      <p className="mt-1 text-sm text-text-muted">
        Escolha um horário disponível sem sair do seu fluxo de cuidado.
      </p>
      <Link
        href={bookingHref}
        className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-brand-primary"
      >
        Ver horários <ArrowRight size={13} />
      </Link>
    </div>
  );
}

const SPECIALTY_LABEL: Record<string, string> = {
  nutricionista: "Nutricionista",
  personal_trainer: "Personal trainer",
  medico: "Médico",
  psicologo: "Psicólogo",
  fisioterapeuta: "Fisioterapeuta",
};

function PatientSpecialistCard({
  specialist,
}: {
  specialist: PatientSpecialist;
}) {
  const profileHref = specialist.slug
    ? `/nutricionistas/${specialist.slug}`
    : specialist.isPrimary
      ? "#especialista"
      : "#encontrar";

  return (
    <article className="rounded-card border border-[var(--color-border)] bg-[var(--color-bg2)] p-5">
      <div className="flex items-start gap-4">
        <div className="relative size-14 flex-shrink-0 overflow-hidden rounded-full border border-white/10 bg-[var(--material-control)]">
          {specialist.avatarUrl ? (
            <Image
              src={specialist.avatarUrl}
              alt={specialist.name}
              fill
              sizes="56px"
              unoptimized
              className="object-cover"
            />
          ) : (
            <span className="grid size-full place-items-center font-syne text-sm font-bold text-text-muted">
              {getInitials(specialist.name)}
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate font-syne text-base font-bold text-text-primary">
              {specialist.name}
            </h3>
            {specialist.isPrimary && (
              <span className="inline-flex items-center gap-1 rounded-full border border-brand-primary/30 bg-brand-primary/10 px-2 py-0.5 text-[9px] font-bold uppercase text-brand-primary">
                <BadgeCheck size={10} />
                Principal
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-text-muted">
            {SPECIALTY_LABEL[specialist.specialty ?? ""] ??
              specialist.specialty?.replaceAll("_", " ") ??
              "Especialista"}
            {specialist.crn ? ` · ${specialist.crn}` : ""}
          </p>
          {specialist.tagline && (
            <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-text-faint">
              {specialist.tagline}
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 border-y border-[var(--color-border)] py-3 text-xs">
        <div>
          <p className="text-[10px] font-bold uppercase text-text-muted">Consultas</p>
          <p className="mt-1 font-syne font-bold text-text-primary">
            {specialist.consultationCount}
          </p>
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase text-text-muted">Próxima</p>
          <p className="mt-1 font-syne font-bold text-text-primary">
            {specialist.nextAppointment
              ? `${formatDate(specialist.nextAppointment.slotDate)}, ${specialist.nextAppointment.slotTime.slice(0, 5)}`
              : "Sem agenda"}
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        {specialist.nextAppointment ? (
          <Link
            href={`/consulta/${specialist.nextAppointment.id}`}
            className="text-xs font-bold text-brand-primary"
          >
            Ver próxima consulta
          </Link>
        ) : (
          <span className="text-xs text-text-muted">Atendimento individual</span>
        )}
        <Link
          href={profileHref}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-text-primary"
        >
          Ver perfil <ExternalLink size={12} />
        </Link>
      </div>
    </article>
  );
}

function AppointmentCard({ appointment }: { appointment: Appointment }) {
  const status = STATUS_LABEL[appointment.status] ?? {
    label: appointment.status,
    tone: "neutral" as const,
  };
  const toneClass =
    status.tone === "success"
      ? "border-brand-primary/30 bg-brand-primary/10 text-brand-primary"
      : status.tone === "warn"
        ? "border-amber-500/30 bg-amber-500/10 text-amber-400"
        : status.tone === "danger"
          ? "border-red-500/30 bg-red-500/10 text-red-400"
          : "border-[var(--color-border)] bg-[var(--material-control)] text-text-muted";

  return (
    <Link
      href={`/consulta/${appointment.id}`}
      className="block rounded-card border border-[var(--color-border)] bg-[var(--color-bg2)] p-4 transition-colors hover:border-brand-primary/35"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-syne text-sm font-bold text-text-primary">
            {TYPE_LABEL[appointment.type] ?? "Consulta"} com{" "}
            {preferredName(appointment.doctorName)}
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-text-muted">
            <Calendar size={11} />
            {formatDate(appointment.slotDate)}
            <span>·</span>
            <Clock size={11} />
            {appointment.slotTime.slice(0, 5)}
          </p>
        </div>
        <span
          className={`inline-flex flex-shrink-0 items-center gap-1 rounded-full border px-2 py-1 text-[9px] font-bold uppercase ${toneClass}`}
        >
          {status.tone === "success" && <CheckCircle2 size={9} />}
          {status.tone === "warn" && <AlertCircle size={9} />}
          {status.label}
        </span>
      </div>
      {appointment.paymentAmount !== null && (
        <p className="mt-3 text-[11px] text-text-muted">
          R$ {appointment.paymentAmount.toFixed(2).replace(".", ",")}
          {appointment.paymentStatus === "paid" && (
            <span className="text-brand-primary"> · pago</span>
          )}
        </p>
      )}
    </Link>
  );
}

function getInitials(name: string): string {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "E"
  );
}

function preferredName(name: string): string {
  const parts = name.split(" ").filter(Boolean);
  const first = parts[0]?.replaceAll(".", "").toLowerCase();
  return first === "dr" || first === "dra"
    ? parts[1] ?? parts[0] ?? "especialista"
    : parts[0] ?? "especialista";
}

function formatDate(date: string): string {
  return new Date(`${date}T12:00:00`).toLocaleDateString("pt-BR", {
    weekday: "short",
    day: "2-digit",
    month: "short",
  });
}
