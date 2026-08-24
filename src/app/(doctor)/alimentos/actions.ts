"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requirePortal } from "@/lib/auth/require";
import type { TablesUpdate } from "@/types/database";

export interface RecipeIngredientInput {
  food_id: string;
  qty_g: number;
}

interface CreateRecipeInput {
  name: string;
  category: string | null;
  ingredients: RecipeIngredientInput[];
  /** Quando true, a receita fica visível a outros nutricionistas. */
  isPublic?: boolean;
}

interface UpdateRecipeInput extends CreateRecipeInput {
  id: string;
}

/** Validação compartilhada entre create e update. Retorna mensagem de erro ou null. */
function validateRecipeInput(input: CreateRecipeInput): string | null {
  const name = input.name?.trim();
  if (!name || name.length < 2) return "Nome obrigatório (mínimo 2 caracteres)";
  if (name.length > 200) return "Nome muito longo (máx 200 caracteres)";
  if (!Array.isArray(input.ingredients) || input.ingredients.length === 0) {
    return "Adicione ao menos um ingrediente";
  }
  if (input.ingredients.length > 50) {
    return "Receita muito complexa (máx 50 ingredientes)";
  }
  for (const ing of input.ingredients) {
    if (!ing.food_id || !Number.isFinite(ing.qty_g) || ing.qty_g <= 0 || ing.qty_g > 5000) {
      return "Quantidade inválida em algum ingrediente (1-5000g)";
    }
  }
  return null;
}

/**
 * Upload de foto pra uma receita. Storage path: recipe-photos/{doctor_id}/{recipe_id}.{ext}
 * - Verifica ownership (só doctor que criou pode subir foto)
 * - Faz upsert (substitui foto existente)
 * - Atualiza image_url do row pro URL público do bucket
 */
export async function uploadRecipeImage(
  recipeId: string,
  formData: FormData,
): Promise<{ ok: boolean; error?: string; url?: string }> {
  const file = formData.get("file") as File | null;
  if (!file || file.size === 0) return { ok: false, error: "Arquivo vazio" };
  if (file.size > 5 * 1024 * 1024) return { ok: false, error: "Arquivo > 5MB" };
  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
  if (!allowedTypes.includes(file.type)) {
    return { ok: false, error: "Formato inválido (use JPG, PNG ou WEBP)" };
  }

  const { doctorId, supabase } = await resolveDoctorId();
  if (!doctorId) return { ok: false, error: "doctor profile not found" };

  // Ownership check
  const { data: recipe, error: fetchErr } = await supabase
    .from("food_library")
    .select("id, doctor_id, recipe_ingredients")
    .eq("id", recipeId)
    .maybeSingle();
  if (fetchErr) return { ok: false, error: fetchErr.message };
  if (!recipe) return { ok: false, error: "Receita não encontrada" };
  if (recipe.doctor_id !== doctorId) return { ok: false, error: "Sem permissão pra editar esta receita" };
  if (!recipe.recipe_ingredients) return { ok: false, error: "Item não é uma receita" };

  // Inferimos ext pelo MIME (mais confiável que file.name em alguns browsers)
  const extByMime: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  };
  const ext = extByMime[file.type] ?? "jpg";
  const path = `${doctorId}/${recipeId}.${ext}`;

  const { error: uploadErr } = await supabase.storage
    .from("recipe-photos")
    .upload(path, file, { upsert: true, contentType: file.type });
  if (uploadErr) return { ok: false, error: uploadErr.message };

  // Cache-bust pra browser pegar a nova foto após upsert
  const { data: urlData } = supabase.storage.from("recipe-photos").getPublicUrl(path);
  const publicUrl = `${urlData.publicUrl}?v=${Date.now()}`;

  const { error: updErr } = await supabase
    .from("food_library")
    .update({ image_url: publicUrl })
    .eq("id", recipeId);
  if (updErr) return { ok: false, error: updErr.message };

  revalidatePath("/alimentos");
  return { ok: true, url: publicUrl };
}

/** Resolve doctor_id a partir do user logado. */
async function resolveDoctorId() {
  const { profile } = await requirePortal("doctor");
  const supabase = await createClient();
  const { data: doctor } = await supabase
    .from("doctors")
    .select("id")
    .eq("profile_id", profile.id)
    .maybeSingle();
  return { doctorId: doctor?.id ?? null, supabase };
}

/**
 * Computa payload de macros agregados pra receita a partir dos ingredientes.
 * Server-side é fonte de verdade — não confia em valores enviados pelo client.
 */
async function computeRecipePayload(
  supabase: Awaited<ReturnType<typeof createClient>>,
  ingredients: RecipeIngredientInput[],
) {
  const ids = Array.from(new Set(ingredients.map((i) => i.food_id)));
  const { data: foods, error } = await supabase
    .from("food_library")
    .select("id, name, ref_weight_g, protein_g, fat_g, carbs_g, fiber_g, sodium_mg, calories")
    .in("id", ids);
  if (error) return { error: error.message };
  if (!foods || foods.length !== ids.length) {
    return { error: "Algum ingrediente não foi encontrado no catálogo" };
  }

  const foodMap = new Map(foods.map((f) => [f.id, f]));
  let totalProtein = 0, totalFat = 0, totalCarbs = 0, totalFiber = 0;
  let totalSodium = 0, totalCalories = 0, totalWeight = 0;
  const enriched = ingredients.map((ing) => {
    const f = foodMap.get(ing.food_id)!;
    const ratio = ing.qty_g / (Number(f.ref_weight_g) || 100);
    totalProtein += Number(f.protein_g) * ratio;
    totalFat += Number(f.fat_g) * ratio;
    totalCarbs += Number(f.carbs_g) * ratio;
    totalFiber += Number(f.fiber_g ?? 0) * ratio;
    totalSodium += Number(f.sodium_mg ?? 0) * ratio;
    totalCalories += Number(f.calories) * ratio;
    totalWeight += ing.qty_g;
    return { food_id: ing.food_id, name: f.name, qty_g: ing.qty_g };
  });

  const r1 = (n: number) => Math.round(n * 10) / 10;
  return {
    payload: {
      ref_qty: totalWeight,
      ref_weight_g: totalWeight,
      protein_g: r1(totalProtein),
      fat_g: r1(totalFat),
      carbs_g: r1(totalCarbs),
      fiber_g: r1(totalFiber),
      sodium_mg: Math.round(totalSodium),
      calories: Math.round(totalCalories),
      recipe_ingredients: enriched,
    },
  };
}

/**
 * Cria receita custom do nutricionista combinando N alimentos da biblioteca.
 * Macros são calculados server-side (somatório ponderado por qty), não confia
 * em valores enviados pelo client. Resultado vira um item normal de food_library
 * (privado, doctor_id setado), com `recipe_ingredients` preservando a composição.
 */
export async function createRecipe(
  input: CreateRecipeInput,
): Promise<{ ok: boolean; error?: string; id?: string }> {
  const validation = validateRecipeInput(input);
  if (validation) return { ok: false, error: validation };

  const { doctorId, supabase } = await resolveDoctorId();
  if (!doctorId) return { ok: false, error: "doctor profile not found" };

  const computed = await computeRecipePayload(supabase, input.ingredients);
  if ("error" in computed) return { ok: false, error: computed.error };

  const { data: inserted, error: insertErr } = await supabase
    .from("food_library")
    .insert({
      name: input.name.trim(),
      brand: null,
      category: input.category,
      unit: "g",
      is_public: input.isPublic === true,
      required_tier: "free",
      doctor_id: doctorId,
      needs_review: false,
      ...computed.payload,
    })
    .select("id")
    .single();

  if (insertErr || !inserted) {
    return { ok: false, error: insertErr?.message ?? "Falha ao salvar receita" };
  }

  revalidatePath("/alimentos");
  return { ok: true, id: inserted.id };
}

/**
 * Atualiza receita existente (mesmo doctor que criou). Recalcula macros
 * server-side a partir dos ingredientes — assim, mudanças nos ingredientes
 * de origem (na library) refletem ao re-salvar a receita.
 */
export async function updateRecipe(
  input: UpdateRecipeInput,
): Promise<{ ok: boolean; error?: string }> {
  if (!input.id) return { ok: false, error: "id obrigatório" };
  const validation = validateRecipeInput(input);
  if (validation) return { ok: false, error: validation };

  const { doctorId, supabase } = await resolveDoctorId();
  if (!doctorId) return { ok: false, error: "doctor profile not found" };

  // Verifica ownership: só o doctor que criou pode editar
  const { data: existing, error: fetchErr } = await supabase
    .from("food_library")
    .select("id, doctor_id, recipe_ingredients")
    .eq("id", input.id)
    .maybeSingle();
  if (fetchErr) return { ok: false, error: fetchErr.message };
  if (!existing) return { ok: false, error: "Receita não encontrada" };
  if (existing.doctor_id !== doctorId) return { ok: false, error: "Sem permissão pra editar esta receita" };
  if (!existing.recipe_ingredients) return { ok: false, error: "Item não é uma receita" };

  const computed = await computeRecipePayload(supabase, input.ingredients);
  if ("error" in computed) return { ok: false, error: computed.error };

  const updatePayload: TablesUpdate<"food_library"> = {
    name: input.name.trim(),
    category: input.category,
    ...computed.payload,
    updated_at: new Date().toISOString(),
  };
  // is_public só é alterado quando explicitamente passado (preserva caso queira manter)
  if (typeof input.isPublic === "boolean") {
    updatePayload.is_public = input.isPublic;
  }
  const { error: updErr } = await supabase
    .from("food_library")
    .update(updatePayload)
    .eq("id", input.id);

  if (updErr) return { ok: false, error: updErr.message };

  revalidatePath("/alimentos");
  return { ok: true };
}
