import Anthropic from "@anthropic-ai/sdk";
import type { SupabaseClient } from "@supabase/supabase-js";

import { matchTacoReference, type TacoMatch } from "./match-taco";
import { fetchOpenFoodFactsProduct } from "./fetch-off";
import { buildAuditUserPrompt, FOOD_AUDITOR_SYSTEM_PROMPT, type FoodForAudit } from "./prompt";
import { parseAuditResponse, type AuditResponse } from "./parse-response";
import { decideAuditAction } from "./decision";
import { buildVerificationLinks } from "./verification-links";
import { isAnthropicBillingError, isBreakerOpen, openBreaker } from "@/lib/apex/_shared/billing-guard";

const useGateway = !!process.env.AI_GATEWAY_API_KEY;
const SONNET_MODEL = useGateway ? "anthropic/claude-sonnet-4-6" : "claude-sonnet-4-6";

function createAnthropic(): Anthropic {
  return useGateway
    ? new Anthropic({
        baseURL: process.env.AI_GATEWAY_BASE_URL ?? "https://ai-gateway.vercel.sh",
        apiKey: process.env.AI_GATEWAY_API_KEY,
      })
    : new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
}

export interface AuditItemResult {
  food_id: string;
  ok: boolean;
  suggestion_id?: string;
  action: "informational" | "flag_name" | "flag_macros" | "low_confidence" | "error";
  reason?: string;
  llm_response?: AuditResponse;
  taco_matches_count?: number;
  off_found?: boolean;
}

/**
 * Audita 1 item da food_library, persiste sugestão e (se aplicável) marca needs_review.
 *
 * Caller é responsável por:
 *  - throttling entre items (delay)
 *  - selecionar quais items processar (filtering)
 *  - encerrar em rate-limit / timeout
 */
export async function auditSingleFood(
  sb: SupabaseClient,
  food: FoodForAudit,
): Promise<AuditItemResult> {
  try {
    // 1. Cross-reference TACO
    const tacoMatches = await matchTacoReference(sb, food.name, 3);

    // 2. Cross-reference OFF (se tem barcode)
    const off = food.barcode ? await fetchOpenFoodFactsProduct(food.barcode) : null;

    // 3. Monta prompt e chama Claude
    const userPrompt = buildAuditUserPrompt(food, tacoMatches, off);
    const anthropic = createAnthropic();

    if (isBreakerOpen()) {
      return { food_id: food.id, ok: false, action: "error", reason: "anthropic_breaker_open" };
    }

    let response;
    try {
      response = await anthropic.messages.create({
        model: SONNET_MODEL,
        max_tokens: 800,
        system: FOOD_AUDITOR_SYSTEM_PROMPT,
        messages: [{ role: "user", content: userPrompt }],
      });
    } catch (err) {
      if (isAnthropicBillingError(err)) {
        openBreaker();
        return { food_id: food.id, ok: false, action: "error", reason: "anthropic_billing" };
      }
      throw err;
    }

    const rawText = response.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("\n");

    const llmResponse = parseAuditResponse(rawText);

    // 4. Persist suggestion (com verification_links pra admin abrir manualmente)
    const verificationLinks = buildVerificationLinks({
      name: food.name,
      brand: food.brand,
      barcode: food.barcode,
    });

    const { data: insertedSuggestion, error: insertErr } = await sb
      .from("food_audit_suggestions")
      .insert({
        food_id: food.id,
        reviewer_model: SONNET_MODEL,
        name_ok: llmResponse.name_ok,
        suggested_name: llmResponse.suggested_name,
        macros_assessment: llmResponse.macros_assessment,
        suggested_macros: llmResponse.suggested_macros,
        confidence: llmResponse.confidence,
        reasoning: llmResponse.reasoning ?? null,
        sources: llmResponse.sources,
        verification_links: verificationLinks,
      })
      .select("id")
      .single();

    if (insertErr) {
      return { food_id: food.id, ok: false, action: "error", reason: insertErr.message };
    }

    // 5. Decide se marca food_library.needs_review
    const decision = decideAuditAction(llmResponse);

    if (decision.kind === "flag_name") {
      await flagFoodForReview(sb, food.id, {
        flag: "ai_name_correction",
        suggested_name: decision.suggested_name,
        ai_suggestion_id: insertedSuggestion.id,
      });
    } else if (decision.kind === "flag_macros") {
      await flagFoodForReview(sb, food.id, {
        flag: decision.flag,
        ai_reason: decision.reason,
        ai_suggestion_id: insertedSuggestion.id,
      });
    }

    return {
      food_id: food.id,
      ok: true,
      suggestion_id: insertedSuggestion.id,
      action: decision.kind === "low_confidence" ? "low_confidence" : decision.kind,
      llm_response: llmResponse,
      taco_matches_count: tacoMatches.length,
      off_found: !!off?.product_name,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { food_id: food.id, ok: false, action: "error", reason: msg };
  }
}

/**
 * Marca needs_review=true e mescla flags em audit_notes sem destruir flags determinísticas existentes.
 */
async function flagFoodForReview(
  sb: SupabaseClient,
  foodId: string,
  newFlags: Record<string, unknown>,
): Promise<void> {
  const { data: current } = await sb
    .from("food_library")
    .select("audit_notes")
    .eq("id", foodId)
    .single();

  const existing = (current?.audit_notes ?? {}) as Record<string, unknown>;
  const existingFlags = Array.isArray(existing.flags)
    ? (existing.flags as Array<Record<string, unknown>>)
    : [];

  const newFlagCode = newFlags.flag as string;
  const alreadyPresent = existingFlags.some((f) => f && (f as { code?: string }).code === newFlagCode);

  const newFlagEntry: Record<string, unknown> = {
    code: newFlagCode,
    ai_suggestion_id: newFlags.ai_suggestion_id,
    flagged_at: new Date().toISOString(),
  };
  if (newFlags.suggested_name) newFlagEntry.suggested_name = newFlags.suggested_name;
  if (newFlags.ai_reason) newFlagEntry.ai_reason = newFlags.ai_reason;

  const merged = {
    ...existing,
    flags: alreadyPresent ? existingFlags : [...existingFlags, newFlagEntry],
  };

  await sb
    .from("food_library")
    .update({ needs_review: true, audit_notes: merged })
    .eq("id", foodId);
}

/**
 * Pega N itens prioritários pra auditar.
 *
 * Estratégia:
 *  1. Itens com `needs_review = true` que ainda não têm food_audit_suggestion (admin já flaggeou via gate determinístico, mas falta opinião IA)
 *  2. Itens sem sugestão IA + sem barcode (catálogo TACO genérico — mais fácil de validar)
 *  3. Itens sem sugestão IA recentes (FIFO)
 *
 * Pula itens com sugestão IA aplicada/rejeitada nos últimos 30 dias (não re-audita).
 */
export async function selectItemsToAudit(
  sb: SupabaseClient,
  limit: number,
): Promise<FoodForAudit[]> {
  // 1) Items que já foram auditados (apply/reject) nos últimos 30 dias: skip.
  // 2) Items sem nenhuma suggestion ainda: prioridade alta, FIFO por updated_at.
  // 3) Items com suggestion pending (não applied, não rejected): skip — admin precisa decidir antes.
  const cutoff = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString();

  const { data: alreadyAudited } = await sb
    .from("food_audit_suggestions")
    .select("food_id")
    .or(`applied.eq.true,rejected.eq.true,reviewed_at.gte.${cutoff}`)
    .limit(5000);

  const auditedSet = new Set((alreadyAudited ?? []).map((r) => r.food_id as string));

  const { data: pending } = await sb
    .from("food_audit_suggestions")
    .select("food_id")
    .eq("applied", false)
    .eq("rejected", false)
    .limit(5000);

  const pendingSet = new Set((pending ?? []).map((r) => r.food_id as string));

  // Pega 3× o batch desejado pra ter folga depois do filtro
  const { data: candidates } = await sb
    .from("food_library")
    .select("id, name, brand, category, calories, protein_g, fat_g, carbs_g, fiber_g, sodium_mg, barcode")
    .eq("is_public", true)
    .order("updated_at", { ascending: true })
    .limit(limit * 5);

  const filtered = (candidates ?? []).filter(
    (c) => !auditedSet.has(c.id as string) && !pendingSet.has(c.id as string),
  );

  return filtered.slice(0, limit) as FoodForAudit[];
}
export type { TacoMatch };
