import { z } from "zod";

const SuggestedMacrosSchema = z.object({
  kcal: z.number().min(0).max(1500),
  protein_g: z.number().min(0).max(110),
  fat_g: z.number().min(0).max(110),
  carbs_g: z.number().min(0).max(110),
  fiber_g: z.number().min(0).max(80).nullable(),
  sodium_mg: z.number().min(0).max(50000).nullable(),
});

const SourceSchema = z.object({
  name: z.string(),
  taco_id: z.string().nullable().optional(),
  match_score: z.number().nullable().optional(),
});

export const AuditResponseSchema = z.object({
  name_ok: z.boolean(),
  suggested_name: z.string().nullable(),
  macros_assessment: z.enum(["consistent", "minor_drift", "major_drift", "implausible"]),
  suggested_macros: SuggestedMacrosSchema.nullable(),
  confidence: z.number().min(0).max(1),
  reasoning: z.string().max(500).nullable().optional().default(""),
  sources: z.array(SourceSchema).default([]),
});

export type AuditResponse = z.infer<typeof AuditResponseSchema>;

/**
 * Parseia o output do LLM, tolerando markdown fences acidentais.
 * Throws se o JSON for inválido ou shape errado.
 */
export function parseAuditResponse(raw: string): AuditResponse {
  let cleaned = raw.trim();

  // Strip markdown code fences se o LLM colocou
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*\n?/, "").replace(/\n?```\s*$/, "");
  }

  // Pega o primeiro objeto JSON ({...}) — defensivo contra prosa antes/depois
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  const parsed = JSON.parse(cleaned) as unknown;
  return AuditResponseSchema.parse(parsed);
}
