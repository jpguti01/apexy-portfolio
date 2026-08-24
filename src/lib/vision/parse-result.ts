// Apex Vision v1 — parser robusto do JSON retornado pelo Claude vision.
//
// Claude às vezes ignora "sem markdown" e retorna ```json ... ``` ou prefixo.
// Este parser:
//   1. Tenta JSON.parse direto
//   2. Se falhar, tenta extrair JSON via regex de match de { ... }
//   3. Valida via Zod
//   4. Retorna {ok: true, data} | {ok: false, error}

import { z } from "zod";
import { MEAL_SLOTS, type VisionScanResult } from "./types";

const VisionItemSchema = z.object({
  name: z.string().min(1).max(120).transform((s) => s.trim().toLowerCase()),
  qty_g: z.number().positive().max(5000),
  confidence: z.enum(["high", "medium", "low"]),
});

export const VisionScanResultSchema = z.object({
  items: z.array(VisionItemSchema).max(10), // permite até 10 mas system prompt pede max 5
  meal_slot_guess: z.enum(MEAL_SLOTS),
  notes: z.string().max(500).optional(),
});

export type ParsedVisionResult =
  | { ok: true; data: VisionScanResult }
  | { ok: false; error: string; raw?: string };

/**
 * Parseia output do Claude com fallbacks. Resiliente a:
 * - JSON puro (caminho feliz)
 * - JSON dentro de ```json ... ```
 * - JSON com texto antes/depois
 * - Aspas tipográficas " " que Claude às vezes retorna
 */
export function parseVisionResult(raw: string): ParsedVisionResult {
  if (!raw || !raw.trim()) {
    return { ok: false, error: "empty_response" };
  }

  // Step 1: normaliza aspas tipográficas + remove ```json fences
  const cleaned = raw
    .replace(/[“”]/g, '"') // " " → "
    .replace(/[‘’]/g, "'") // ' ' → '
    .replace(/^```(?:json)?\s*/i, "") // remove ```json no início
    .replace(/\s*```\s*$/i, "")      // remove ``` no fim
    .trim();

  // Step 2: tenta parse direto
  let jsonText: string | null = cleaned;
  try {
    const parsed = JSON.parse(cleaned);
    return validateAndReturn(parsed, raw);
  } catch {
    // segue pra fallback regex
  }

  // Step 3: fallback — extrai primeiro bloco { ... } via regex (gulosa)
  const match = cleaned.match(/\{[\s\S]*\}/);
  if (!match) {
    return { ok: false, error: "no_json_block_found", raw: raw.slice(0, 200) };
  }
  jsonText = match[0];
  try {
    const parsed = JSON.parse(jsonText);
    return validateAndReturn(parsed, raw);
  } catch (err) {
    return {
      ok: false,
      error: `json_parse_failed: ${(err as Error).message}`,
      raw: raw.slice(0, 200),
    };
  }
}

function validateAndReturn(parsed: unknown, raw: string): ParsedVisionResult {
  const result = VisionScanResultSchema.safeParse(parsed);
  if (!result.success) {
    return {
      ok: false,
      error: `schema_invalid: ${result.error.issues[0]?.message ?? "unknown"}`,
      raw: raw.slice(0, 200),
    };
  }
  return { ok: true, data: result.data };
}
