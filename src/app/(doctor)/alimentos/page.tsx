import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requirePortal } from "@/lib/auth/require";
import { getCurrentDoctorTier, hasAtLeastTier } from "@/lib/tiers";
import { getAllowedPrescriptionTabs } from "@/lib/doctor/prescription-access";
import { FoodLibraryManager } from "@/components/doctor/food-library-manager";

const INITIAL_FOOD_LIMIT = 120;

function computeUsageMap(meals: Array<{ foods_json: unknown }>): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const m of meals) {
    const foods = Array.isArray(m.foods_json) ? (m.foods_json as Array<{ name?: string }>) : [];
    for (const f of foods) {
      const name = (f.name ?? "").trim().toLowerCase();
      if (!name) continue;
      counts[name] = (counts[name] ?? 0) + 1;
    }
  }
  return counts;
}

export default async function AlimentosPage({
  searchParams,
}: {
  searchParams: Promise<{ show_review?: string }>;
}) {
  const { profile } = await requirePortal("doctor");
  const supabase = await createClient();
  const params = await searchParams;
  const includeUnverified = params.show_review === "true";

  const { data: doctor } = await supabase
    .from("doctors")
    .select("id, specialty")
    .eq("profile_id", profile.id)
    .maybeSingle();

  // Especialidade sem aba de nutrição: redireciona pro dashboard.
  if (!getAllowedPrescriptionTabs(doctor?.specialty ?? null).includes("nutrition")) {
    redirect("/dashboard");
  }

  const doctorId = doctor?.id ?? null;

  const tier = await getCurrentDoctorTier(supabase);
  const hasPro = hasAtLeastTier(tier, "pro");

  // Free vê só itens públicos com required_tier='free' (TACO genéricos) + os próprios privados.
  // Pro/master vê todos os públicos + os próprios privados.
  // needs_review=true é escondido por default (catálogo "pristine"); admin pode opt-in
  // via ?show_review=true para revisar/aprovar manualmente.
  // Supabase REST tem max_rows config (default 1000) que ignora .range() único —
  // paginamos client-side acumulando até esgotar.
  type FoodRow = Awaited<ReturnType<typeof buildQuery>>["data"] extends (infer T)[] | null ? T : never;
  function buildQuery() {
    let q = supabase
      .from("food_library")
      .select("*", { count: "exact" })
      .order("name", { ascending: true });
    if (!includeUnverified) q = q.eq("needs_review", false);
    if (!hasPro) {
      q = doctorId
        ? q.or(`and(is_public.eq.true,required_tier.eq.free),doctor_id.eq.${doctorId}`)
        : q.eq("is_public", true).eq("required_tier", "free");
    } else {
      q = doctorId
        ? q.or(`is_public.eq.true,doctor_id.eq.${doctorId}`)
        : q.eq("is_public", true);
    }
    return q;
  }

  const { data: foods, count: foodCount } = await buildQuery().range(0, INITIAL_FOOD_LIMIT - 1);

  const today = new Date().toISOString().split("T")[0];
  const { data: meals } = doctorId
    ? await supabase.from("nutrition_plan_meals")
        .select(`foods_json, nutrition_plans!inner ( doctor_id, valid_until )`)
        .eq("nutrition_plans.doctor_id", doctorId)
        .or(`valid_until.is.null,valid_until.gte.${today}`, { referencedTable: "nutrition_plans" })
    : { data: [] as { foods_json: unknown }[] };

  const usageByName = computeUsageMap(meals ?? []);

  // Admin-only: count items in quarantine pra mostrar badge no header.
  let pendingReviewCount = 0;
  if (profile.role === "admin") {
    const { count } = await supabase
      .from("food_library")
      .select("*", { count: "exact", head: true })
      .eq("needs_review", true);
    pendingReviewCount = count ?? 0;
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6 flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Biblioteca de alimentos</h1>
          <p className="text-sm text-text-muted mt-1">
            Base compartilhada (público) + sua base privada. Reutilizada em todos os planos nutricionais.
          </p>
        </div>
        {profile.role === "admin" && pendingReviewCount > 0 && (
          <Link
            href="/alimentos/revisao"
            className="inline-flex items-center gap-2 text-xs font-medium bg-[#EAB308]/10 hover:bg-[#EAB308]/15 border border-[#EAB308]/30 hover:border-[#EAB308]/50 text-[#EAB308] rounded-input px-3 py-1.5 transition-colors"
          >
            <AlertTriangle size={13} />
            {pendingReviewCount} em revisão
          </Link>
        )}
      </div>
      <FoodLibraryManager
        doctorId={doctorId}
        initialFoods={(foods ?? []) as FoodRow[]}
        initialTotal={foodCount ?? foods?.length ?? 0}
        usageByName={usageByName}
        doctorTier={tier}
        includeUnverified={includeUnverified}
      />
    </div>
  );
}
