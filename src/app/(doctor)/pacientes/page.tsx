import { getLocale } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { requirePortal } from "@/lib/auth/require";
import { PatientsList, type PatientRow } from "@/components/doctor/patients-list";
import { EmptyState } from "@/components/ui/empty-state";
import { EmptyPatients } from "@/components/ui/empty-state-illustrations";
import { PageHeader } from "@/components/doctor/page-header";
import { NewPatientButton } from "./_components/new-patient-button";
import { HelpContextButton } from "@/components/academy/help-context-button";

type PatientsPageLocale = "pt-BR" | "en" | "es" | "fr" | "de" | "zh-CN";

const PATIENTS_PAGE_COPY: Record<PatientsPageLocale, {
  title: string;
  subtitle: (count: number) => string;
  fallbackName: string;
  emptyTitle: string;
  emptyDescription: string;
}> = {
  "pt-BR": {
    title: "Meus pacientes",
    subtitle: (count) => `${count} ${count === 1 ? "paciente vinculado" : "pacientes vinculados"} a voce`,
    fallbackName: "Paciente",
    emptyTitle: "Nenhum paciente vinculado",
    emptyDescription: "Adicione um paciente manualmente ou aguarde alguem escolher voce como especialista.",
  },
  en: {
    title: "My patients",
    subtitle: (count) => `${count} ${count === 1 ? "patient" : "patients"} linked to you`,
    fallbackName: "Patient",
    emptyTitle: "No linked patients",
    emptyDescription: "Add a patient manually or wait for someone to choose you as their specialist.",
  },
  es: {
    title: "Mis pacientes",
    subtitle: (count) => `${count} ${count === 1 ? "paciente vinculado" : "pacientes vinculados"} a ti`,
    fallbackName: "Paciente",
    emptyTitle: "No hay pacientes vinculados",
    emptyDescription: "Agrega un paciente manualmente o espera a que alguien te elija como especialista.",
  },
  fr: {
    title: "Mes patients",
    subtitle: (count) => `${count} ${count === 1 ? "patient associe" : "patients associes"} a votre compte`,
    fallbackName: "Patient",
    emptyTitle: "Aucun patient associe",
    emptyDescription: "Ajoutez un patient manuellement ou attendez qu'une personne vous choisisse comme specialiste.",
  },
  de: {
    title: "Meine Patienten",
    subtitle: (count) => `${count} ${count === 1 ? "verknupfter Patient" : "verknupfte Patienten"}`,
    fallbackName: "Patient",
    emptyTitle: "Keine verknupften Patienten",
    emptyDescription: "Fugen Sie einen Patienten manuell hinzu oder warten Sie, bis jemand Sie als Spezialisten auswahlt.",
  },
  "zh-CN": {
    title: "我的患者",
    subtitle: (count) => `已关联 ${count} 位患者`,
    fallbackName: "患者",
    emptyTitle: "暂无关联患者",
    emptyDescription: "手动添加患者，或等待用户选择你作为专家。",
  },
};

function getPatientsPageCopy(locale: string) {
  return PATIENTS_PAGE_COPY[(locale in PATIENTS_PAGE_COPY ? locale : "pt-BR") as PatientsPageLocale];
}

export default async function PacientesPage() {
  const { profile } = await requirePortal("doctor");
  const supabase = await createClient();
  const locale = await getLocale();
  const copy = getPatientsPageCopy(locale);

  const { data: doctor } = await supabase
    .from("doctors")
    .select("id, specialty")
    .eq("profile_id", profile.id)
    .maybeSingle();

  const baseQuery = supabase
    .from("patients")
    .select(
      `id, goal, birth_date, subscription_tier,
       profiles!patients_profile_id_fkey (name, phone, avatar_url, claim_status)`,
    )
    .order("created_at", { ascending: false });

  const { data: patients } = doctor?.id
    ? await baseQuery.eq("assigned_doctor_id", doctor.id)
    : await baseQuery;

  const patientIds = patients?.map((p) => p.id) ?? [];
  const { data: latestCheckins } = patientIds.length > 0
    ? await supabase
        .from("daily_checkins")
        .select("patient_id, weight_kg, date")
        .in("patient_id", patientIds)
        .order("date", { ascending: false })
    : { data: [] };

  const { data: activeInvites } = patientIds.length > 0
    ? await supabase
        .from("patient_invitations")
        .select("patient_id, expires_at")
        .in("patient_id", patientIds)
        .is("consumed_at", null)
        .is("superseded_at", null)
    : { data: [] };

  const lastCheckinByPatient = new Map<string, { weightKg: number | null; date: string }>();
  for (const c of latestCheckins ?? []) {
    if (!lastCheckinByPatient.has(c.patient_id)) {
      lastCheckinByPatient.set(c.patient_id, { weightKg: c.weight_kg, date: c.date });
    }
  }

  const inviteByPatient = new Map<string, "active" | "expired">();
  const now = Date.now();
  for (const inv of activeInvites ?? []) {
    inviteByPatient.set(
      inv.patient_id,
      new Date(inv.expires_at).getTime() > now ? "active" : "expired",
    );
  }

  const rows: PatientRow[] = (patients ?? []).map((p) => {
    const prof = Array.isArray(p.profiles) ? p.profiles[0] : p.profiles;
    const claimStatus = (prof?.claim_status ?? "claimed") as "claimed" | "unclaimed";
    return {
      id: p.id,
      name: prof?.name ?? copy.fallbackName,
      avatarUrl: prof?.avatar_url ?? null,
      goal: p.goal,
      birthDate: p.birth_date,
      tier: p.subscription_tier ?? "free",
      lastCheckin: lastCheckinByPatient.get(p.id) ?? null,
      claimStatus,
      inviteState:
        claimStatus === "unclaimed"
          ? (inviteByPatient.get(p.id) ?? "expired")
          : null,
    };
  });

  const doctorName = profile.name ?? "";
  const doctorSpecialty = doctor?.specialty ?? "";

  return (
    <div data-design="2.0" className="max-w-5xl mx-auto">
      <PageHeader
        title={copy.title}
        subtitle={copy.subtitle(rows.length)}
        actions={<NewPatientButton doctorName={doctorName} doctorSpecialty={doctorSpecialty} />}
        titleAccessory={<HelpContextButton menu="pacientes" />}
      />

      {rows.length === 0 ? (
        <EmptyState
          illustration={<EmptyPatients />}
          title={copy.emptyTitle}
          description={copy.emptyDescription}
        />
      ) : (
        <PatientsList patients={rows} />
      )}
    </div>
  );
}
