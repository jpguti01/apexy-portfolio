import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { AlertTriangle, Stethoscope } from "lucide-react";
import { requirePortal } from "@/lib/auth/require";
import { createClient } from "@/lib/supabase/server";
import { untyped } from "@/lib/supabase/untyped";
import { PageHeader } from "@/components/doctor/page-header";
import type { Tables } from "@/types/database";
import {
  buildMedicalCohortSummary,
  buildMedicalWorkspace,
  calculateAge,
  type MedicalAnamneseInput,
  type MedicalCheckinInput,
  type MedicalExamInput,
  type MedicalHormoneProfileInput,
  type MedicalHormoneTherapyInput,
  type MedicalPatientInput,
  type MedicalSignedEncounterInput,
} from "@/lib/medical/workspace";
import { MedicalCommandCenter } from "./_components/medical-command-center";

type ProfileJoin = { name: string | null };
type AnamneseRow = Tables<"anamneses">;
type CheckinRow = Pick<
  Tables<"daily_checkins">,
  "patient_id" | "date" | "weight_kg" | "sleep_hours" | "mood" | "trained" | "hr_rest_bpm" | "recovery_score" | "source"
>;
type LabExamRow = Pick<
  Tables<"lab_exams">,
  "id" | "patient_id" | "exam_date" | "lab_name" | "status" | "notes" | "results"
>;
type HormoneProfileRow = {
  patient_id: string;
  pathway: string;
  consent_at: string | null;
  sports_context: string | null;
};
type HormoneTherapyRow = {
  patient_id: string;
  name: string;
  category: string;
  active: boolean | null;
  started_on: string | null;
  medically_prescribed: boolean | null;
};
type MedicalEncounterRow = {
  id: string;
  patient_id: string;
  status: string;
  signed_at: string;
  signature_hash: string;
  signature_version: string | null;
};

function normalizeProfile(raw: unknown): ProfileJoin | null {
  if (Array.isArray(raw)) return (raw[0] as ProfileJoin | undefined) ?? null;
  return (raw as ProfileJoin | null) ?? null;
}

function groupByPatient<T extends { patient_id: string }>(rows: T[] | null | undefined): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const row of rows ?? []) {
    const current = map.get(row.patient_id) ?? [];
    current.push(row);
    map.set(row.patient_id, current);
  }
  return map;
}

export default async function MedicalAreaPage() {
  const [{ profile }, supabase, t] = await Promise.all([
    requirePortal("doctor"),
    createClient(),
    getTranslations("medical"),
  ]);

  const { data: doctor } = await supabase
    .from("doctors")
    .select("id, specialty")
    .eq("profile_id", profile.id)
    .maybeSingle();

  const specialty = doctor?.specialty ?? null;
  const canUseMedicalArea = profile.role === "admin" || specialty === "medico";

  if (!canUseMedicalArea) {
    return (
      <div data-design="2.0" className="mx-auto max-w-5xl">
        <PageHeader title={t("access.title")} subtitle={t("access.subtitle")} />
        <section className="rounded-card border border-amber-400/30 bg-amber-400/10 p-6">
          <div className="flex items-start gap-4">
            <span className="grid size-10 place-items-center rounded-input bg-amber-400/15 text-amber-300">
              <AlertTriangle size={20} />
            </span>
            <div>
              <h2 className="font-syne text-lg font-bold text-text-primary">{t("access.card_title")}</h2>
              <p className="mt-2 max-w-2xl text-sm text-text-muted">{t("access.card_body")}</p>
              <Link
                href="/preferencias/perfil/identidade"
                className="mt-4 inline-flex items-center gap-2 rounded-input border border-amber-400/40 px-4 py-2 text-sm font-semibold text-amber-300"
              >
                <Stethoscope size={15} />
                {t("access.cta")}
              </Link>
            </div>
          </div>
        </section>
      </div>
    );
  }

  const doctorId = doctor?.id ?? "";
  const hormoneDb = untyped(supabase);

  const { data: patients } = doctorId
    ? await supabase
        .from("patients")
        .select(`
          id, goal, birth_date, sex, height_cm, contraindications,
          profiles!patients_profile_id_fkey (name)
        `)
        .eq("assigned_doctor_id", doctorId)
        .order("created_at", { ascending: false })
        .limit(40)
    : { data: [] };

  const patientIds = (patients ?? []).map((patient) => patient.id);

  const [
    anamnesesRes,
    checkinsRes,
    examsRes,
    hormoneProfilesRes,
    hormoneTherapiesRes,
    medicalEncountersRes,
  ] = patientIds.length > 0
    ? await Promise.all([
        supabase
          .from("anamneses")
          .select("*")
          .in("patient_id", patientIds)
          .order("recorded_at", { ascending: false })
          .limit(120),
        supabase
          .from("daily_checkins")
          .select("patient_id, date, weight_kg, sleep_hours, mood, trained, hr_rest_bpm, recovery_score, source")
          .in("patient_id", patientIds)
          .order("date", { ascending: false })
          .limit(800),
        supabase
          .from("lab_exams")
          .select("id, patient_id, exam_date, lab_name, status, notes, results")
          .in("patient_id", patientIds)
          .order("exam_date", { ascending: false })
          .limit(200),
        hormoneDb
          .from("hormone_care_profiles")
          .select("patient_id, pathway, consent_at, sports_context")
          .in("patient_id", patientIds),
        hormoneDb
          .from("hormone_therapies")
          .select("patient_id, name, category, active, started_on, medically_prescribed")
          .in("patient_id", patientIds)
          .order("created_at", { ascending: false })
          .limit(200),
        hormoneDb
          .from("medical_encounters")
          .select("id, patient_id, status, signed_at, signature_hash, signature_version")
          .in("patient_id", patientIds)
          .order("signed_at", { ascending: false })
          .limit(120),
      ])
    : [
        { data: [] },
        { data: [] },
        { data: [] },
        { data: [] },
        { data: [] },
        { data: [] },
      ];

  const anamnesesByPatient = groupByPatient((anamnesesRes.data ?? []) as AnamneseRow[]);
  const checkinsByPatient = groupByPatient((checkinsRes.data ?? []) as CheckinRow[]);
  const examsByPatient = groupByPatient((examsRes.data ?? []) as LabExamRow[]);
  const hormoneProfileRows = (hormoneProfilesRes.data ?? []) as HormoneProfileRow[];
  const hormoneTherapyRows = (hormoneTherapiesRes.data ?? []) as HormoneTherapyRow[];
  const medicalEncounterRows = (medicalEncountersRes.data ?? []) as MedicalEncounterRow[];
  const hormoneProfileByPatient = new Map(
    hormoneProfileRows.map((row) => [row.patient_id, row]),
  );
  const hormoneTherapiesByPatient = groupByPatient(hormoneTherapyRows);
  const medicalEncountersByPatient = groupByPatient(medicalEncounterRows);

  const today = new Date();
  const patientInputs: MedicalPatientInput[] = (patients ?? []).map((patient) => {
    const profileRow = normalizeProfile(patient.profiles);
    const latestAnamnese = anamnesesByPatient.get(patient.id)?.[0] ?? null;
    const hormoneProfile = hormoneProfileByPatient.get(patient.id) ?? null;

    return {
      id: patient.id,
      name: profileRow?.name ?? t("fallback.patient"),
      age: calculateAge(patient.birth_date, today),
      goal: patient.goal,
      sex: patient.sex,
      heightCm: patient.height_cm,
      contraindications: patient.contraindications ?? [],
      latestAnamnese: latestAnamnese
        ? ({
            recordedAt: latestAnamnese.recorded_at,
            chiefComplaint: latestAnamnese.chief_complaint,
            medications: latestAnamnese.medications,
            allergies: latestAnamnese.allergies,
            personalHistory: latestAnamnese.personal_history,
            familyHistory: latestAnamnese.family_history,
            observations: latestAnamnese.observations,
            supplementsUsed: latestAnamnese.supplements_used,
            habitsSleep: latestAnamnese.habits_sleep,
          } satisfies MedicalAnamneseInput)
        : null,
      checkins: (checkinsByPatient.get(patient.id) ?? []).map((checkin) => ({
        date: checkin.date,
        weightKg: checkin.weight_kg,
        sleepHours: checkin.sleep_hours,
        mood: checkin.mood,
        trained: checkin.trained,
        hrRestBpm: checkin.hr_rest_bpm,
        recoveryScore: checkin.recovery_score,
        source: checkin.source,
      } satisfies MedicalCheckinInput)),
      exams: (examsByPatient.get(patient.id) ?? []).map((exam) => ({
        id: exam.id,
        examDate: exam.exam_date,
        labName: exam.lab_name,
        status: exam.status,
        notes: exam.notes,
        results: exam.results,
      } satisfies MedicalExamInput)),
      hormoneProfile: hormoneProfile
        ? ({
            pathway: hormoneProfile.pathway,
            consentAt: hormoneProfile.consent_at,
            sportsContext: hormoneProfile.sports_context,
          } satisfies MedicalHormoneProfileInput)
        : null,
      hormoneTherapies: (hormoneTherapiesByPatient.get(patient.id) ?? []).map((therapy) => ({
        name: therapy.name,
        category: therapy.category,
        active: therapy.active,
        startDate: therapy.started_on,
        declaredBy: therapy.medically_prescribed ? "professional" : "patient",
      } satisfies MedicalHormoneTherapyInput)),
      signedEncounters: (medicalEncountersByPatient.get(patient.id) ?? []).map((encounter) => ({
        id: encounter.id,
        status: encounter.status,
        signedAt: encounter.signed_at,
        signatureHash: encounter.signature_hash,
        signatureVersion: encounter.signature_version,
      } satisfies MedicalSignedEncounterInput)),
    };
  });

  const workspaces = patientInputs.map((patient) => buildMedicalWorkspace(patient, today));
  const cohort = buildMedicalCohortSummary(workspaces);

  return (
    <div data-design="2.0" className="mx-auto max-w-[1500px]">
      <PageHeader
        title={t("page.title")}
        subtitle={t("page.subtitle")}
        actions={
          <Link
            href="/pacientes"
            className="inline-flex items-center gap-2 rounded-input border border-[var(--color-border)] px-4 py-2 text-sm font-semibold text-text-primary transition-colors hover:border-[var(--color-border-mid)]"
          >
            <Stethoscope size={15} />
            {t("page.patient_records")}
          </Link>
        }
      />
      <MedicalCommandCenter workspaces={workspaces} cohort={cohort} />
    </div>
  );
}
