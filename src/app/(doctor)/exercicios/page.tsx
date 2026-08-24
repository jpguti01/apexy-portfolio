import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requirePortal } from "@/lib/auth/require";
import { getCurrentDoctorTier, hasAtLeastTier } from "@/lib/tiers";
import { getAllowedPrescriptionTabs } from "@/lib/doctor/prescription-access";
import { ExerciseLibraryManager } from "@/components/doctor/exercise-library-manager";

export default async function ExerciciosPage() {
  const { profile } = await requirePortal("doctor");
  const supabase = await createClient();

  const { data: doctor } = await supabase
    .from("doctors")
    .select("id, specialty")
    .eq("profile_id", profile.id)
    .maybeSingle();

  // Especialidade sem aba de treino: redireciona pro dashboard.
  if (!getAllowedPrescriptionTabs(doctor?.specialty ?? null).includes("workout")) {
    redirect("/dashboard");
  }

  const doctorId = doctor?.id ?? null;
  const tier = await getCurrentDoctorTier(supabase);
  const hasPro = hasAtLeastTier(tier, "pro");

  // Free vê só itens públicos com required_tier='free' + os próprios privados.
  // Pro/master vê todos os públicos + os próprios privados.
  // Supabase REST tem max_rows cap (default 1000) que ignora .order single-shot —
  // paginamos pra suportar biblioteca crescer sem cortar resultados.
  type Row = Awaited<ReturnType<typeof buildQuery>>["data"] extends (infer T)[] | null ? T : never;
  function buildQuery() {
    let q = supabase
      .from("exercise_library")
      .select("*")
      .order("name", { ascending: true });
    if (!hasPro) {
      q = doctorId
        ? q.or(`and(is_public.eq.true,required_tier.eq.free),doctor_id.eq.${doctorId}`)
        : q.eq("is_public", true).eq("required_tier", "free");
    }
    return q;
  }
  const PAGE_SIZE = 1000;
  const exercises: Row[] = [];
  for (let from = 0; from < 20000; from += PAGE_SIZE) {
    const { data } = await buildQuery().range(from, from + PAGE_SIZE - 1);
    if (!data || data.length === 0) break;
    exercises.push(...(data as Row[]));
    if (data.length < PAGE_SIZE) break;
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-text-primary">Biblioteca de exercícios</h1>
        <p className="text-sm text-text-muted mt-1">
          Base compartilhada (público) + sua base privada. Reutilizada em todos os planos de treino.
        </p>
      </div>
      <ExerciseLibraryManager
        doctorId={doctorId}
        initialExercises={exercises ?? []}
        doctorTier={tier}
      />
    </div>
  );
}
