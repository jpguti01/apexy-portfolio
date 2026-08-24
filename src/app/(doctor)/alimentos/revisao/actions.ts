"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth/require";
import type { TablesUpdate } from "@/types/database";

/** Aprova item: marca needs_review=false e limpa audit_notes. Admin-only. */
export async function approveItem(id: string): Promise<{ ok: boolean; error?: string }> {
  const { profile } = await requireUser();
  if (profile.role !== "admin") return { ok: false, error: "forbidden" };

  const supabase = await createClient();
  const { error } = await supabase
    .from("food_library")
    .update({ needs_review: false, audit_notes: null })
    .eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/alimentos/revisao");
  revalidatePath("/alimentos");
  return { ok: true };
}

interface CorrectInput {
  id: string;
  protein_g: number;
  fat_g: number;
  carbs_g: number;
  fiber_g: number | null;
  sodium_mg: number | null;
  calories: number;
}

/** Corrige tabela nutricional + aprova num só ato (sai da quarentena). */
export async function correctItem(input: CorrectInput): Promise<{ ok: boolean; error?: string }> {
  const { profile } = await requireUser();
  if (profile.role !== "admin") return { ok: false, error: "forbidden" };

  // Validação básica — backend de novo aplica o gate auditor (sodium absurd, macros >100)
  if (input.protein_g < 0 || input.fat_g < 0 || input.carbs_g < 0 || input.calories < 0) {
    return { ok: false, error: "valores negativos não são aceitos" };
  }
  if (input.protein_g + input.fat_g + input.carbs_g > 105) {
    return { ok: false, error: "soma de macros excede 105g/100g — verifique" };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("food_library")
    .update({
      protein_g: input.protein_g,
      fat_g: input.fat_g,
      carbs_g: input.carbs_g,
      fiber_g: input.fiber_g,
      sodium_mg: input.sodium_mg,
      calories: input.calories,
      needs_review: false,
      audit_notes: { corrected_at: new Date().toISOString(), corrected_by: profile.id },
    })
    .eq("id", input.id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/alimentos/revisao");
  revalidatePath("/alimentos");
  return { ok: true };
}

interface ApplyAiInput {
  suggestion_id: string;
  food_id: string;
  apply_name: boolean;
  apply_macros: boolean;
}

/**
 * Aplica uma sugestão IA (rename, macros, ou ambos) e marca a suggestion como applied.
 * Tira o item da fila (needs_review=false) se todos os flags forem resolvidos.
 */
export async function applyAiSuggestion(input: ApplyAiInput): Promise<{ ok: boolean; error?: string }> {
  const { profile } = await requireUser();
  if (profile.role !== "admin") return { ok: false, error: "forbidden" };

  const supabase = await createClient();

  const { data: suggestion, error: sErr } = await supabase
    .from("food_audit_suggestions")
    .select("id, food_id, suggested_name, suggested_macros, applied, rejected")
    .eq("id", input.suggestion_id)
    .single();

  if (sErr || !suggestion) return { ok: false, error: "suggestion not found" };
  if (suggestion.applied) return { ok: false, error: "já aplicada" };
  if (suggestion.rejected) return { ok: false, error: "já rejeitada" };
  if (suggestion.food_id !== input.food_id) return { ok: false, error: "food_id mismatch" };

  const foodUpdate: TablesUpdate<"food_library"> = {};
  if (input.apply_name && suggestion.suggested_name) {
    foodUpdate.name = suggestion.suggested_name;
  }
  if (input.apply_macros && suggestion.suggested_macros) {
    const m = suggestion.suggested_macros as {
      kcal: number; protein_g: number; fat_g: number; carbs_g: number;
      fiber_g: number | null; sodium_mg: number | null;
    };
    if (m.protein_g < 0 || m.fat_g < 0 || m.carbs_g < 0 || m.kcal < 0) {
      return { ok: false, error: "valores negativos rejeitados" };
    }
    if (m.protein_g + m.fat_g + m.carbs_g > 105) {
      return { ok: false, error: "soma de macros > 105g/100g" };
    }
    foodUpdate.protein_g = m.protein_g;
    foodUpdate.fat_g = m.fat_g;
    foodUpdate.carbs_g = m.carbs_g;
    foodUpdate.fiber_g = m.fiber_g;
    foodUpdate.sodium_mg = m.sodium_mg;
    foodUpdate.calories = m.kcal;
  }

  if (Object.keys(foodUpdate).length === 0) {
    return { ok: false, error: "nada a aplicar (selecione nome ou macros)" };
  }

  foodUpdate.needs_review = false;
  foodUpdate.audit_notes = {
    ai_applied_at: new Date().toISOString(),
    ai_applied_by: profile.id,
    ai_suggestion_id: suggestion.id,
  };

  const { error: uErr } = await supabase.from("food_library").update(foodUpdate).eq("id", input.food_id);
  if (uErr) return { ok: false, error: uErr.message };

  await supabase
    .from("food_audit_suggestions")
    .update({ applied: true, applied_at: new Date().toISOString(), applied_by: profile.id })
    .eq("id", input.suggestion_id);

  revalidatePath("/alimentos/revisao");
  revalidatePath("/alimentos");
  return { ok: true };
}

/** Rejeita uma sugestão IA. Item continua em fila pra revisão manual. */
export async function rejectAiSuggestion(
  suggestionId: string,
  reason?: string,
): Promise<{ ok: boolean; error?: string }> {
  const { profile } = await requireUser();
  if (profile.role !== "admin") return { ok: false, error: "forbidden" };

  const supabase = await createClient();
  const { error } = await supabase
    .from("food_audit_suggestions")
    .update({
      rejected: true,
      rejected_at: new Date().toISOString(),
      rejected_by: profile.id,
      rejected_reason: reason ?? null,
    })
    .eq("id", suggestionId);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/alimentos/revisao");
  return { ok: true };
}

/** Dispara auditoria IA em até N items prioritários (max 10). */
export async function runAiBatchNow(maxItems = 10): Promise<{
  ok: boolean;
  error?: string;
  processed?: number;
  informational?: number;
  flag_name?: number;
  flag_macros?: number;
  low_confidence?: number;
  errored?: number;
}> {
  const { profile } = await requireUser();
  if (profile.role !== "admin") return { ok: false, error: "forbidden" };

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return { ok: false, error: "missing supabase env" };
  if (!process.env.ANTHROPIC_API_KEY && !process.env.AI_GATEWAY_API_KEY) {
    return { ok: false, error: "missing anthropic credentials" };
  }

  const { createClient: createAdminClient } = await import("@supabase/supabase-js");
  const sb = createAdminClient(url, key, { auth: { persistSession: false } });

  const { auditSingleFood, selectItemsToAudit } = await import("@/lib/food-auditor/audit-item");

  const cap = Math.min(Math.max(maxItems, 1), 10);
  const items = await selectItemsToAudit(sb, cap);
  if (items.length === 0) {
    return { ok: true, processed: 0 };
  }

  const stats = { processed: 0, informational: 0, flag_name: 0, flag_macros: 0, low_confidence: 0, errored: 0 };
  for (const food of items) {
    const r = await auditSingleFood(sb, food);
    stats.processed++;
    if (r.ok) {
      if (r.action === "informational") stats.informational++;
      else if (r.action === "flag_name") stats.flag_name++;
      else if (r.action === "flag_macros") stats.flag_macros++;
      else if (r.action === "low_confidence") stats.low_confidence++;
    } else stats.errored++;
    if (stats.processed < items.length) await new Promise((res) => setTimeout(res, 700));
  }

  revalidatePath("/alimentos/revisao");
  return { ok: true, ...stats };
}

/** Dispara auditoria IA sob demanda em 1 item específico. */
export async function runAiAuditNow(foodId: string): Promise<{ ok: boolean; error?: string }> {
  const { profile } = await requireUser();
  if (profile.role !== "admin") return { ok: false, error: "forbidden" };

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return { ok: false, error: "missing supabase env" };

  const { createClient: createAdminClient } = await import("@supabase/supabase-js");
  const sb = createAdminClient(url, key, { auth: { persistSession: false } });

  const { data: food, error } = await sb
    .from("food_library")
    .select("id, name, brand, category, calories, protein_g, fat_g, carbs_g, fiber_g, sodium_mg, barcode")
    .eq("id", foodId)
    .single();
  if (error || !food) return { ok: false, error: "food not found" };

  const { auditSingleFood } = await import("@/lib/food-auditor/audit-item");
  const result = await auditSingleFood(sb, food);

  revalidatePath("/alimentos/revisao");
  revalidatePath("/alimentos");
  return result.ok
    ? { ok: true }
    : { ok: false, error: result.reason ?? "falha desconhecida" };
}

/** Remove o item do catálogo (last resort pra dados muito ruins). */
export async function deleteItem(id: string): Promise<{ ok: boolean; error?: string }> {
  const { profile } = await requireUser();
  if (profile.role !== "admin") return { ok: false, error: "forbidden" };

  const supabase = await createClient();
  const { error } = await supabase.from("food_library").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/alimentos/revisao");
  revalidatePath("/alimentos");
  return { ok: true };
}
