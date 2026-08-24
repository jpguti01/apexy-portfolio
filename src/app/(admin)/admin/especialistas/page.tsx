import Link from "next/link";
import {
  BadgeCheck,
  Eye,
  EyeOff,
  MapPin,
  ShieldCheck,
  Stethoscope,
  UserRoundCheck,
  Users,
} from "lucide-react";
import { requirePortal } from "@/lib/auth/require";
import { getDemoIds, pgInList } from "@/lib/admin/demo-filter";
import { createAdminClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { CredentialActions } from "./credential-actions";

type SpecialistProfile = {
  name: string | null;
  phone: string | null;
  avatar_url: string | null;
  city: string | null;
  state: string | null;
  created_at: string | null;
  user_id: string | null;
};

type SpecialistRow = {
  id: string;
  profile_id: string;
  specialty: string | null;
  crn: string | null;
  subscription_tier: string | null;
  subscription_started_at: string | null;
  subscription_expires_at: string | null;
  is_listed_in_marketplace: boolean | null;
  public_slug: string | null;
  public_city: string | null;
  public_consultation_mode: string | null;
  accepting_pro_patients: boolean | null;
  accepting_master_patients: boolean | null;
  max_pro_patients: number | null;
  max_master_patients: number | null;
  trust_tier: string | null;
  created_at: string;
  profile: SpecialistProfile | SpecialistProfile[] | null;
};

type SettingRow = {
  doctor_id: string;
  tagline: string | null;
  formation: string | null;
  years_experience: number | null;
  price_primeira_consulta: number | null;
  photo_url: string | null;
};

type PatientAssignmentRow = {
  id: string;
  assigned_doctor_id: string | null;
};

type CredentialRow = {
  id: string;
  doctor_id: string;
  credential_type: string;
  credential_number: string;
  issuing_body: string | null;
  verification_status: string;
  verification_notes: string | null;
};

const MODE_LABELS: Record<string, string> = {
  online: "Online",
  presencial: "Presencial",
  both: "Online + presencial",
};

const TIER_LABELS: Record<string, string> = {
  free: "Free",
  pro: "Pro",
  master: "Master",
};

const TRUST_LABELS: Record<string, string> = {
  unranked: "Sem ranking",
  bronze: "Bronze",
  silver: "Prata",
  gold: "Ouro",
};

export default async function AdminEspecialistasPage() {
  await requirePortal("admin");

  const admin = createAdminClient();
  const demo = await getDemoIds(admin);
  const demoDoctorList = pgInList(demo.doctorIds);

  let doctorsQuery = admin
    .from("doctors")
    .select(
      `
        id,
        profile_id,
        specialty,
        crn,
        subscription_tier,
        subscription_started_at,
        subscription_expires_at,
        is_listed_in_marketplace,
        public_slug,
        public_city,
        public_consultation_mode,
        accepting_pro_patients,
        accepting_master_patients,
        max_pro_patients,
        max_master_patients,
        trust_tier,
        created_at,
        profile:profiles!doctors_profile_id_fkey (
          name,
          phone,
          avatar_url,
          city,
          state,
          created_at,
          user_id
        )
      `,
    )
    .order("created_at", { ascending: false });

  if (demoDoctorList) {
    doctorsQuery = doctorsQuery.not("id", "in", demoDoctorList);
  }

  const { data: doctorsData } = await doctorsQuery;
  const specialists = (doctorsData ?? []) as unknown as SpecialistRow[];
  const doctorIds = specialists.map((doctor) => doctor.id);

  let settingsRows: SettingRow[] = [];
  let assignmentRows: PatientAssignmentRow[] = [];
  let credentialRows: CredentialRow[] = [];

  if (doctorIds.length > 0) {
    let patientsQuery = admin
      .from("patients")
      .select("id, assigned_doctor_id")
      .in("assigned_doctor_id", doctorIds);

    const demoPatientList = pgInList(demo.patientIds);
    if (demoPatientList) {
      patientsQuery = patientsQuery.not("id", "in", demoPatientList);
    }

    const [settingsResult, patientsResult, credentialsResult] = await Promise.all([
      admin
        .from("doctor_settings")
        .select(
          "doctor_id, tagline, formation, years_experience, price_primeira_consulta, photo_url",
        )
        .in("doctor_id", doctorIds),
      patientsQuery,
      admin
        .from("professional_credentials")
        .select("id,doctor_id,credential_type,credential_number,issuing_body,verification_status,verification_notes")
        .in("doctor_id", doctorIds),
    ]);

    settingsRows = (settingsResult.data ?? []) as SettingRow[];
    assignmentRows = (patientsResult.data ?? []) as PatientAssignmentRow[];
    credentialRows = (credentialsResult.data ?? []) as unknown as CredentialRow[];
  }

  const settingsByDoctor = new Map(settingsRows.map((row) => [row.doctor_id, row]));
  const credentialByDoctor = new Map(credentialRows.map((row) => [row.doctor_id, row]));
  const patientCountByDoctor = new Map<string, number>();

  for (const row of assignmentRows) {
    if (!row.assigned_doctor_id) continue;
    patientCountByDoctor.set(
      row.assigned_doctor_id,
      (patientCountByDoctor.get(row.assigned_doctor_id) ?? 0) + 1,
    );
  }

  const listedCount = specialists.filter((doctor) => doctor.is_listed_in_marketplace).length;
  const acceptingCount = specialists.filter(
    (doctor) => doctor.accepting_pro_patients || doctor.accepting_master_patients,
  ).length;
  const activePatients = assignmentRows.length;
  const withTrustTier = specialists.filter(
    (doctor) => doctor.trust_tier && doctor.trust_tier !== "unranked",
  ).length;

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[var(--color-primary)]/35 bg-[var(--color-primary)]/10 px-3 py-1 text-xs font-semibold text-[var(--color-primary)]">
            <UserRoundCheck size={14} />
            Admin privado
          </div>
          <h1 className="font-syne text-3xl font-extrabold text-[var(--color-text)]">
            Especialistas
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--color-muted)]">
            Todos os especialistas cadastrados na plataforma, com dados de perfil,
            marketplace, capacidade e pacientes vinculados.
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--color-border)]/70 bg-[var(--color-bg2)]/70 px-4 py-3 text-sm text-[var(--color-muted)]">
          <span className="font-semibold text-[var(--color-text)]">{specialists.length}</span>{" "}
          especialistas catalogados
        </div>
      </header>

      <section className="grid gap-3 md:grid-cols-4">
        <MetricCard
          icon={Stethoscope}
          label="Total cadastrado"
          value={specialists.length}
          detail="Especialistas reais, sem contas demo"
        />
        <MetricCard
          icon={Eye}
          label="No marketplace"
          value={listedCount}
          detail="Perfis visiveis publicamente"
        />
        <MetricCard
          icon={Users}
          label="Pacientes vinculados"
          value={activePatients}
          detail="Pacientes ativos sob especialistas"
        />
        <MetricCard
          icon={ShieldCheck}
          label="Com trust tier"
          value={withTrustTier}
          detail="Bronze, prata ou ouro"
        />
      </section>

      <section className="overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)]/70 shadow-[0_18px_60px_rgba(0,0,0,0.22)]">
        <div className="flex items-center justify-between border-b border-[var(--color-border)]/70 px-5 py-4">
          <div>
            <h2 className="font-syne text-lg font-bold text-[var(--color-text)]">
              Diretório administrativo
            </h2>
            <p className="text-sm text-[var(--color-muted)]">
              Visualização operacional dos especialistas que podem atender pacientes.
            </p>
          </div>
          <div className="hidden rounded-full border border-[var(--color-border)] px-3 py-1 text-xs text-[var(--color-muted)] md:block">
            {acceptingCount} aceitando pacientes
          </div>
        </div>

        {specialists.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-dashed border-[var(--color-border)] text-[var(--color-muted)]">
              <UserRoundCheck size={22} />
            </div>
            <h3 className="font-syne text-lg font-bold text-[var(--color-text)]">
              Nenhum especialista cadastrado ainda
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-[var(--color-muted)]">
              Assim que profissionais criarem cadastro, eles aparecerão aqui para
              acompanhamento administrativo.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1120px] text-sm">
              <thead className="bg-white/[0.025] text-left text-[11px] uppercase tracking-[0.14em] text-[var(--color-muted)]">
                <tr>
                  <th className="px-5 py-3 font-semibold">Especialista</th>
                  <th className="px-5 py-3 font-semibold">Credencial</th>
                  <th className="px-5 py-3 font-semibold">Área</th>
                  <th className="px-5 py-3 font-semibold">Plano</th>
                  <th className="px-5 py-3 font-semibold">Marketplace</th>
                  <th className="px-5 py-3 font-semibold">Pacientes</th>
                  <th className="px-5 py-3 font-semibold">Cadastro</th>
                </tr>
              </thead>
              <tbody>
                {specialists.map((doctor) => {
                  const profile = pickOne(doctor.profile);
                  const settings = settingsByDoctor.get(doctor.id);
                  const credential = credentialByDoctor.get(doctor.id);
                  const patientCount = patientCountByDoctor.get(doctor.id) ?? 0;
                  const capacity = (doctor.max_pro_patients ?? 0) + (doctor.max_master_patients ?? 0);
                  const name = profile?.name?.trim() || "Especialista sem nome";
                  const avatar = settings?.photo_url || profile?.avatar_url;

                  return (
                    <tr
                      key={doctor.id}
                      className="border-t border-[var(--color-border)]/70 align-top transition-colors hover:bg-white/[0.025]"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-start gap-3">
                          <Avatar name={name} src={avatar} />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[var(--color-text)]">
                              {name}
                            </p>
                            <p className="mt-0.5 text-xs text-[var(--color-muted)]">
                              {profile?.phone ?? "Telefone não informado"}
                            </p>
                            {settings?.tagline && (
                              <p className="mt-2 max-w-[260px] text-xs leading-relaxed text-[var(--color-muted)]">
                                {settings.tagline}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        {credential ? (
                          <>
                            <p className="font-medium text-[var(--color-text)]">
                              {credential.credential_type} {credential.credential_number}
                            </p>
                            <p className="mt-1 text-xs text-[var(--color-muted)]">
                              {credential.issuing_body ?? "Órgão não informado"}
                            </p>
                            <Pill tone={credential.verification_status === "verified" ? "primary" : "neutral"}>
                              {credential.verification_status === "verified" ? "Verificada" : credential.verification_status === "rejected" ? "Rejeitada" : "Pendente"}
                            </Pill>
                            {credential.verification_status !== "verified" && (
                              <CredentialActions credentialId={credential.id} />
                            )}
                          </>
                        ) : (
                          <span className="text-xs text-[var(--color-muted)]">Não enviada</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium text-[var(--color-text)]">
                          {doctor.specialty ?? "Especialidade pendente"}
                        </p>
                        <p className="mt-1 text-xs text-[var(--color-muted)]">
                          {doctor.crn ? `CRN ${doctor.crn}` : "Conselho não informado"}
                        </p>
                        {settings?.formation && (
                          <p className="mt-2 max-w-[210px] text-xs text-[var(--color-muted)]">
                            {settings.formation}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-2">
                          <Pill tone={doctor.subscription_tier === "master" ? "primary" : "neutral"}>
                            {TIER_LABELS[doctor.subscription_tier ?? ""] ?? "Free"}
                          </Pill>
                          <Pill tone={trustTone(doctor.trust_tier)}>
                            {TRUST_LABELS[doctor.trust_tier ?? ""] ?? "Sem ranking"}
                          </Pill>
                        </div>
                        <p className="mt-2 text-xs text-[var(--color-muted)]">
                          Desde {formatDate(doctor.subscription_started_at)}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          {doctor.is_listed_in_marketplace ? (
                            <Eye size={15} className="text-[var(--color-primary)]" />
                          ) : (
                            <EyeOff size={15} className="text-[var(--color-muted)]" />
                          )}
                          <span className="font-medium text-[var(--color-text)]">
                            {doctor.is_listed_in_marketplace ? "Visível" : "Oculto"}
                          </span>
                        </div>
                        <div className="mt-2 flex items-center gap-1.5 text-xs text-[var(--color-muted)]">
                          <MapPin size={13} />
                          {doctor.public_city || profileLocation(profile) || "Local não informado"}
                        </div>
                        <p className="mt-1 text-xs text-[var(--color-muted)]">
                          {MODE_LABELS[doctor.public_consultation_mode ?? ""] ?? "Modo pendente"}
                        </p>
                        {doctor.public_slug && (
                          <Link
                            href={`/nutricionistas/${doctor.public_slug}`}
                            className="mt-2 inline-flex text-xs font-semibold text-[var(--color-primary)] hover:underline"
                          >
                            Ver perfil público
                          </Link>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[var(--color-text)]">
                          {patientCount}
                          <span className="text-xs font-normal text-[var(--color-muted)]">
                            {" "}
                            / {capacity > 0 ? capacity : "sem limite"}
                          </span>
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          <Pill tone={doctor.accepting_pro_patients ? "primary" : "muted"}>
                            Pro
                          </Pill>
                          <Pill tone={doctor.accepting_master_patients ? "primary" : "muted"}>
                            Master
                          </Pill>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-[var(--color-text)]">{formatDate(doctor.created_at)}</p>
                        <p className="mt-1 text-xs text-[var(--color-muted)]">
                          Perfil: {formatDate(profile?.created_at)}
                        </p>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: typeof Stethoscope;
  label: string;
  value: number;
  detail: string;
}) {
  return (
    <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)]/65 p-4">
      <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
        <Icon size={18} />
      </div>
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-muted)]">
        {label}
      </p>
      <p className="mt-2 text-3xl font-bold text-[var(--color-text)]">{value}</p>
      <p className="mt-1 text-xs text-[var(--color-muted)]">{detail}</p>
    </div>
  );
}

function Avatar({ name, src }: { name: string; src?: string | null }) {
  if (src) {
    return (

      <img
        src={src}
        alt=""
        className="h-11 w-11 rounded-2xl border border-[var(--color-border)] object-cover"
      />
    );
  }

  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[var(--color-primary)]/25 bg-[var(--color-primary)]/10 text-sm font-bold text-[var(--color-primary)]">
      {initials(name)}
    </div>
  );
}

function Pill({
  tone,
  children,
}: {
  tone: "primary" | "neutral" | "muted" | "gold" | "silver" | "bronze";
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold",
        tone === "primary" &&
          "border-[var(--color-primary)]/35 bg-[var(--color-primary)]/10 text-[var(--color-primary)]",
        tone === "neutral" && "border-white/10 bg-white/[0.04] text-[var(--color-text)]",
        tone === "muted" && "border-white/10 bg-transparent text-[var(--color-muted)]",
        tone === "gold" && "border-amber-300/35 bg-amber-300/10 text-amber-200",
        tone === "silver" && "border-slate-200/35 bg-slate-200/10 text-slate-100",
        tone === "bronze" && "border-orange-300/35 bg-orange-300/10 text-orange-200",
      )}
    >
      {tone === "gold" && <BadgeCheck size={12} />}
      {children}
    </span>
  );
}

function pickOne<T>(value: T | T[] | null): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value;
}

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function formatDate(value?: string | null): string {
  if (!value) return "-";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(value));
}

function profileLocation(profile: SpecialistProfile | null): string | null {
  if (!profile?.city && !profile?.state) return null;
  return [profile.city, profile.state].filter(Boolean).join("/");
}

function trustTone(value?: string | null): "neutral" | "gold" | "silver" | "bronze" {
  if (value === "gold") return "gold";
  if (value === "silver") return "silver";
  if (value === "bronze") return "bronze";
  return "neutral";
}
