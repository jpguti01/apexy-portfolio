import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export type PricingRule = Database["public"]["Tables"]["specialty_pricing_rules"]["Row"];

export async function getPricingRule(
  supabase: SupabaseClient<Database>,
  specialty: string,
): Promise<PricingRule | null> {
  const { data } = await supabase
    .from("specialty_pricing_rules")
    .select("*")
    .eq("specialty", specialty)
    .maybeSingle();
  return data;
}

export async function listActivePricingRules(
  supabase: SupabaseClient<Database>,
): Promise<PricingRule[]> {
  const { data } = await supabase
    .from("specialty_pricing_rules")
    .select("*")
    .eq("active", true)
    .order("display_name");
  return data ?? [];
}
