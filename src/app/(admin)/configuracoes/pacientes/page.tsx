import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { TierSelect } from "./_components/tier-select";
import type { Tier } from "@/lib/tiers";
import { getDemoIds, pgInList } from "@/lib/admin/demo-filter";

export default async function AdminPacientesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("user_id", user.id)
    .single();
  if (profile?.role !== "admin") redirect("/hoje");

  const demo = await getDemoIds(supabase);
  const demoPatientList = pgInList(demo.patientIds);

  let patientsQuery = supabase
    .from("patients")
    .select(
      "id, subscription_tier, subscription_started_at, profile:profiles(name, phone)"
    )
    .order("subscription_started_at", { ascending: false, nullsFirst: false });
  if (demoPatientList) patientsQuery = patientsQuery.not("id", "in", demoPatientList);
  const { data: patients } = await patientsQuery;

  type Row = {
    id: string;
    subscription_tier: Tier | null;
    subscription_started_at: string | null;
    profile:
      | { name: string | null; phone: string | null }
      | { name: string | null; phone: string | null }[]
      | null;
  };

  const rows = (patients ?? []) as Row[];

  return (
    <div className="max-w-4xl mx-auto px-5 py-8">
      <h1 className="font-syne text-2xl font-extrabold text-text-primary mb-6">
        Pacientes
      </h1>
      <div className="bg-app-bg2 border border-border-subtle rounded-cardLg overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[var(--material-card)] text-text-muted text-xs uppercase tracking-wider">
            <tr>
              <th className="text-left px-4 py-3">Nome</th>
              <th className="text-left px-4 py-3">Telefone</th>
              <th className="text-left px-4 py-3">Desde</th>
              <th className="text-left px-4 py-3">Tier</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => {
              const prof = Array.isArray(p.profile) ? p.profile[0] : p.profile;
              return (
                <tr key={p.id} className="border-t border-border-subtle">
                  <td className="px-4 py-3 text-text-primary">
                    {prof?.name ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-text-muted">
                    {prof?.phone ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-text-muted">
                    {p.subscription_started_at
                      ? new Date(p.subscription_started_at).toLocaleDateString(
                          "pt-BR"
                        )
                      : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <TierSelect
                      patientId={p.id}
                      current={(p.subscription_tier ?? "free") as Tier}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
