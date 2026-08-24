import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Retorna os nomes de alimentos mais usados pelo doctor nos últimos N dias,
 * ordenados por frequência desc, limitados a `limit` resultados.
 *
 * Aggregação client-side em JS porque foods_json é jsonb e queries SQL pra
 * unnest/group nele ficariam complexas (e o volume é pequeno: ~30d * 3 plans/d
 * * 4 meals * 5 foods = ~1800 entries no pior caso).
 *
 * Retorna array de nomes lowercase pra match case-insensitive em FoodSearchInput.
 */
export async function getRecentFoodNamesByDoctor(
  supabase: SupabaseClient,
  doctorId: string,
  days = 60,
  limit = 30,
): Promise<string[]> {
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

  // Pega todas as meals dos planos do doctor nos últimos N dias.
  // O .select com inner join garante que só meals de planos DESSE doctor entram.
  const { data, error } = await supabase
    .from("nutrition_plan_meals")
    .select("foods_json, nutrition_plans!inner ( doctor_id, updated_at )")
    .eq("nutrition_plans.doctor_id", doctorId)
    .gte("nutrition_plans.updated_at", cutoff);

  if (error || !data) return [];

  // Agrega contagem por nome (lowercase pra match consistente)
  const counts: Record<string, number> = {};
  for (const meal of data) {
    const foods = Array.isArray(meal.foods_json) ? (meal.foods_json as Array<{ name?: string }>) : [];
    for (const f of foods) {
      const name = (f.name ?? "").trim().toLowerCase();
      if (!name) continue;
      counts[name] = (counts[name] ?? 0) + 1;
    }
  }

  // Ordena por count desc + alfabético como tiebreaker, retorna top N
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([name]) => name);
}
