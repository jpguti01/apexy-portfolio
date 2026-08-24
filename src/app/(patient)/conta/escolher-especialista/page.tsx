import { redirect } from "next/navigation";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { SpecialistPicker, type SpecialistCandidate } from "./_components/specialist-picker";

export const dynamic = "force-dynamic";

export default async function EscolherEspecialistaPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .eq("user_id", user.id)
    .single();
  if (!profile) redirect("/login");

  const { data: patient } = await supabase
    .from("patients")
    .select("id, subscription_tier, needs_master_selection, nutrition_goal")
    .eq("profile_id", profile.id)
    .maybeSingle();
  if (!patient) redirect("/conta");

  if (patient.subscription_tier !== "master") redirect("/conta/plano");

  const { data: existingAssignments } = await supabase
    .from("specialist_assignments")
    .select("id, doctor_id")
    .eq("patient_id", patient.id)
    .eq("tier", "master")
    .is("ended_at", null)
    .limit(2);

  const existingCount = existingAssignments?.length ?? 0;
  if (existingCount >= 2) redirect("/conta");
  const requiredSpecialists = Math.max(1, 2 - existingCount);

  const admin = createAdminClient();

  const { data: doctorRows, error: doctorsErr } = await admin
    .from("doctors")
    .select("id, specialty, accepting_master_patients, max_master_patients, profile_id")
    .eq("accepting_master_patients", true);

  if (doctorsErr) {
    console.error("[escolher-especialista] doctors fetch error", doctorsErr);
  }

  const candidates: SpecialistCandidate[] = [];
  const doctorList = doctorRows ?? [];

  if (doctorList.length > 0) {
    const doctorIds = doctorList.map((doctor) => doctor.id);
    const profileIds = doctorList.map((doctor) => doctor.profile_id).filter(Boolean) as string[];

    const [
      { data: profileRows, error: profilesErr },
      { data: settingsRows, error: settingsErr },
      { data: assignmentRows, error: assignmentsErr },
    ] = await Promise.all([
      admin.from("profiles").select("id, name, avatar_url, user_id").in("id", profileIds),
      admin
        .from("doctor_settings")
        .select("doctor_id, bio, photo_url, tagline, years_experience")
        .in("doctor_id", doctorIds),
      admin
        .from("specialist_assignments")
        .select("doctor_id, id")
        .in("doctor_id", doctorIds)
        .eq("tier", "master")
        .is("ended_at", null),
    ]);

    if (profilesErr) console.error("[escolher-especialista] profiles error", profilesErr);
    if (settingsErr) console.error("[escolher-especialista] settings error", settingsErr);
    if (assignmentsErr) console.error("[escolher-especialista] assignments error", assignmentsErr);

    const profileById = new Map((profileRows ?? []).map((profile) => [profile.id, profile]));
    const settingsByDoctorId = new Map((settingsRows ?? []).map((settings) => [settings.doctor_id, settings]));
    const assignmentCountByDoctor = new Map<string, number>();

    for (const assignment of assignmentRows ?? []) {
      assignmentCountByDoctor.set(
        assignment.doctor_id,
        (assignmentCountByDoctor.get(assignment.doctor_id) ?? 0) + 1,
      );
    }

    const existingDoctorIds = new Set((existingAssignments ?? []).map((assignment) => assignment.doctor_id));

    for (const doctor of doctorList) {
      if (existingDoctorIds.has(doctor.id)) continue;

      const activeCount = assignmentCountByDoctor.get(doctor.id) ?? 0;
      const maxCount = doctor.max_master_patients ?? 10;
      if (activeCount >= maxCount) continue;

      if (!doctor.profile_id) continue;
      const prof = profileById.get(doctor.profile_id);
      if (!prof) continue;

      const settings = settingsByDoctorId.get(doctor.id);

      candidates.push({
        id: doctor.id,
        name: prof.name ?? "Especialista",
        avatar_url: settings?.photo_url ?? prof.avatar_url ?? null,
        user_id: prof.user_id ?? "",
        specialty: doctor.specialty ?? "general",
        tagline: settings?.tagline ?? null,
        bio: settings?.bio ?? null,
        years_experience: settings?.years_experience ?? null,
        slots_left: maxCount - activeCount,
      });
    }
  }

  console.log(
    `[escolher-especialista] doctors=${doctorList.length} candidates=${candidates.length} existing=${existingCount}`,
  );

  return (
    <div data-design="2.0" className="pb-40 pt-10 md:pt-16 max-w-3xl mx-auto px-6">
      <div className="mb-8">
        <p className="font-syne text-[10px] font-bold tracking-[0.16em] uppercase text-brand-primary mb-2">
          Plano Master Duo
        </p>
        <h1 className="font-syne text-3xl font-extrabold text-text-primary mb-2">
          Escolha seus dois especialistas
        </h1>
        <p className="text-sm text-text-muted">
          O Master Duo inclui dois acompanhamentos humanos conectados. Monte uma dupla
          complementar para cuidar do seu plano, agenda, chat e revisoes.
          {existingCount === 1 ? " Voce ja tem um especialista ativo; escolha o segundo para concluir." : ""}
        </p>
      </div>

      <SpecialistPicker
        candidates={candidates}
        requiredCount={requiredSpecialists}
        existingCount={existingCount}
        totalCount={2}
      />
    </div>
  );
}
