import Link from "next/link";
import { Dumbbell, FileText } from "lucide-react";
import { PrintButton } from "@/components/gym/print-button";
import { requireUser } from "@/lib/auth/require";
import { resolveActiveGymForProfile } from "@/lib/gym/context";
import { createClient } from "@/lib/supabase/server";

type MemberRow = {
  id: string;
  status: string;
  patient_id: string;
  patients: {
    id: string;
    profiles: { name: string; phone: string | null } | null;
  } | null;
};

type ExerciseRow = {
  id: string;
  name: string;
  sets: number | null;
  reps: string | null;
  rest_seconds: number | null;
  sort_order: number;
};

type PlanRow = {
  id: string;
  patient_id: string;
  title: string;
  description: string | null;
  day_of_week: string | null;
  created_at: string | null;
  workout_plan_exercises: ExerciseRow[] | null;
};

export default async function ImpressaoPage() {
  const { profile } = await requireUser();
  const supabase = await createClient();
  const context = await resolveActiveGymForProfile(supabase, profile.id);
  if (!context) return null;

  const { data: membersData } = await supabase
    .from("gym_members")
    .select("id, status, patient_id, patients!inner(id, profiles!patients_profile_id_fkey(name, phone))")
    .eq("gym_id", context.gym.id)
    .eq("status", "active")
    .order("joined_at", { ascending: false })
    .limit(80);

  const members = (membersData ?? []) as unknown as MemberRow[];
  const patientIds = members.map((m) => m.patient_id);

  const { data: plansData } = patientIds.length
    ? await supabase
        .from("workout_plans")
        .select("id, patient_id, title, description, day_of_week, created_at, workout_plan_exercises(id, name, sets, reps, rest_seconds, sort_order)")
        .in("patient_id", patientIds)
        .order("created_at", { ascending: false })
    : { data: [] };

  const latestPlanByPatient = new Map<string, PlanRow>();
  for (const plan of (plansData ?? []) as unknown as PlanRow[]) {
    if (!latestPlanByPatient.has(plan.patient_id)) latestPlanByPatient.set(plan.patient_id, plan);
  }

  const withPlan = members.filter((m) => latestPlanByPatient.has(m.patient_id)).length;

  return (
    <div className="mx-auto max-w-6xl p-8 print:max-w-none print:p-0 lg:p-12">
      <header className="mb-8 flex flex-col gap-4 print:hidden md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-muted)]">
            Operacao de sala
          </p>
          <h1 className="mt-2 text-3xl font-semibold">Impressao de treinos</h1>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[var(--color-muted)]">
            Gere fichas simples para recepcao, treino assistido ou contingencia quando o aluno estiver sem celular.
          </p>
        </div>
        <PrintButton />
      </header>

      <div className="mb-6 grid gap-3 print:hidden md:grid-cols-3">
        <Kpi label="Membros ativos" value={String(members.length)} />
        <Kpi label="Com plano" value={String(withPlan)} />
        <Kpi label="Sem plano" value={String(Math.max(0, members.length - withPlan))} />
      </div>

      {members.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--color-border)] p-12 text-center print:hidden">
          <FileText className="mx-auto mb-3 h-8 w-8 text-[var(--color-muted)]" />
          <h2 className="font-semibold">Nenhum membro ativo para imprimir</h2>
          <p className="mt-1 text-sm text-[var(--color-muted)]">Importe membros primeiro para liberar fichas.</p>
          <Link href="/gym/membros/csv-import" className="mt-5 inline-flex rounded-xl bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-[var(--color-on-primary)]">
            Importar CSV
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 print:block">
          {members.map((member) => {
            const plan = latestPlanByPatient.get(member.patient_id);
            const patientName = member.patients?.profiles?.name ?? "Aluno";
            const exercises = (plan?.workout_plan_exercises ?? []).slice().sort((a, b) => a.sort_order - b.sort_order);

            return (
              <article
                key={member.id}
                className="break-inside-avoid rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)] p-6 print:mb-6 print:rounded-none print:border-black print:bg-white print:text-black"
              >
                <div className="mb-5 flex items-start justify-between gap-4 border-b border-[var(--color-border)] pb-4 print:border-black">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-muted)] print:text-black">
                      {context.gym.name}
                    </p>
                    <h2 className="mt-1 text-2xl font-semibold">{patientName}</h2>
                    <p className="mt-1 text-sm text-[var(--color-muted)] print:text-black">
                      {member.patients?.profiles?.phone ?? "telefone nao informado"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[var(--color-border)] px-3 py-2 text-right text-xs print:border-black">
                    <span className="block uppercase tracking-wider text-[var(--color-muted)] print:text-black">Plano</span>
                    <strong className="mt-1 block text-sm">{plan?.title ?? "Sem plano ativo"}</strong>
                  </div>
                </div>

                {plan ? (
                  <>
                    {plan.description && (
                      <p className="mb-4 rounded-xl bg-[var(--color-bg)] p-3 text-sm text-[var(--color-muted)] print:bg-white print:text-black">
                        {plan.description}
                      </p>
                    )}
                    <div className="overflow-hidden rounded-xl border border-[var(--color-border)] print:rounded-none print:border-black">
                      <table className="w-full text-sm">
                        <thead className="bg-[var(--color-bg)] print:bg-white">
                          <tr>
                            <th className="p-3 text-left">Exercicio</th>
                            <th className="w-20 p-3 text-left">Series</th>
                            <th className="w-24 p-3 text-left">Reps</th>
                            <th className="w-24 p-3 text-left">Descanso</th>
                          </tr>
                        </thead>
                        <tbody>
                          {exercises.length > 0 ? (
                            exercises.map((exercise) => (
                              <tr key={exercise.id} className="border-t border-[var(--color-border)] print:border-black">
                                <td className="p-3 font-medium">{exercise.name}</td>
                                <td className="p-3">{exercise.sets ?? "-"}</td>
                                <td className="p-3">{exercise.reps ?? "-"}</td>
                                <td className="p-3">{exercise.rest_seconds ? `${exercise.rest_seconds}s` : "-"}</td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan={4} className="p-5 text-center text-[var(--color-muted)] print:text-black">
                                Plano sem exercicios cadastrados.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </>
                ) : (
                  <div className="rounded-xl border border-dashed border-[var(--color-border)] p-6 text-center text-sm text-[var(--color-muted)] print:border-black print:text-black">
                    <Dumbbell className="mx-auto mb-2 h-6 w-6" />
                    Sem plano de treino cadastrado para este membro.
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)] p-4">
      <strong className="block text-2xl">{value}</strong>
      <span className="text-xs uppercase tracking-wider text-[var(--color-muted)]">{label}</span>
    </div>
  );
}
