import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

/**
 * Patient Memory — long-term facts sobre o paciente que o Apex acumula em
 * conversas e injeta no system prompt pra evitar repetição.
 *
 * Migration: 20260430_011_patient_memory.sql
 *
 * Categorias canônicas (key) — não obrigatórias mas recomendadas pra
 * agrupar e priorizar facts relevantes:
 */
export const MEMORY_KEYS = [
  "allergy",            // alérgico a glúten / lactose / amendoim
  "dietary_restriction", // vegetariano / vegano / kosher / halal
  "dislike",            // não gosta de berinjela / brócolis
  "preference",         // prefere doce / salgado / shakes
  "injury",             // lesão lombar dez/2025 / joelho ruim
  "medical_condition",  // diabético / hipertenso (não-diagnóstico, info do paciente)
  "medication",         // toma metformina 850mg
  "training_history",   // 3 anos de musculação / iniciante / atleta
  "work_schedule",      // turno noturno / home office / viaja muito
  "preferred_meal_time", // janta às 22h / não toma café da manhã
  "goal_emotional",     // quer confiança pra praia / saúde dos filhos
  "milestone",          // perdeu 10kg em 2025 / fez maratona
  "note",               // qualquer outra observação relevante
] as const;

export type MemoryKey = (typeof MEMORY_KEYS)[number] | string;

export type MemorySource = "user_chat" | "doctor_input" | "check_in" | "apex_inferred";

export interface MemoryFact {
  id?: number;
  patient_id: string;
  key: string;
  value: string;
  source: MemorySource;
  confidence?: number;
  expires_at?: string | null;
}

type DbClient = SupabaseClient<Database>;

/**
 * Salva um fato sobre o paciente. UNIQUE(patient_id, key, value) garante
 * idempotência — chamadas repetidas com mesmo trio só atualizam updated_at.
 */
export async function saveFact(
  supabase: DbClient,
  fact: MemoryFact,
): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.from("patient_memory").upsert(
    {
      patient_id: fact.patient_id,
      key: fact.key,
      value: fact.value,
      source: fact.source,
      confidence: fact.confidence ?? 70,
      expires_at: fact.expires_at ?? null,
    },
    { onConflict: "patient_id,key,value" },
  );
  if (error) {
    console.error("[apex/memory] saveFact failed", error);
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

/**
 * Lê todos os fatos não expirados de um paciente, ordenados por confiança DESC.
 * Filter `keys`: subset de categorias (omitir = todas).
 */
export async function recallFacts(
  supabase: DbClient,
  patientId: string,
  options: { keys?: string[]; limit?: number } = {},
): Promise<MemoryFact[]> {
  const limit = options.limit ?? 50;
  let query = supabase
    .from("patient_memory")
    .select("id, patient_id, key, value, source, confidence, expires_at")
    .eq("patient_id", patientId)
    .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
    .order("confidence", { ascending: false })
    .limit(limit);
  if (options.keys && options.keys.length > 0) {
    query = query.in("key", options.keys);
  }
  const { data, error } = await query;
  if (error) {
    console.error("[apex/memory] recallFacts failed", error);
    return [];
  }
  return (data ?? []) as MemoryFact[];
}

/**
 * Resume os fatos do paciente em texto compacto pra injetar no system prompt.
 * Top-K facts ordenados por confiança. Agrupa por key.
 */
export function summarizeFactsForPrompt(facts: MemoryFact[]): string {
  if (facts.length === 0) return "";
  const grouped = new Map<string, string[]>();
  for (const f of facts) {
    const arr = grouped.get(f.key) ?? [];
    arr.push(f.value);
    grouped.set(f.key, arr);
  }
  const lines: string[] = [];
  // Ordem prioritária: alergias e restrições primeiro (impactam plano)
  const PRIORITY: string[] = [
    "allergy",
    "dietary_restriction",
    "medical_condition",
    "medication",
    "injury",
    "dislike",
    "preference",
    "training_history",
    "work_schedule",
    "preferred_meal_time",
    "goal_emotional",
    "milestone",
    "note",
  ];
  for (const key of PRIORITY) {
    const values = grouped.get(key);
    if (!values) continue;
    lines.push(`- ${key}: ${values.join(", ")}`);
  }
  // Keys não-priorizadas (custom)
  for (const [key, values] of grouped.entries()) {
    if (PRIORITY.includes(key)) continue;
    lines.push(`- ${key}: ${values.join(", ")}`);
  }
  return lines.join("\n");
}

/**
 * Remove um fato. Usado pelo paciente em /conta/memoria ou pelo agente quando
 * deteta contradição (paciente diz "não tenho mais alergia").
 */
export async function forgetFact(
  supabase: DbClient,
  patientId: string,
  key: string,
  value?: string,
): Promise<{ ok: boolean }> {
  let query = supabase
    .from("patient_memory")
    .delete()
    .eq("patient_id", patientId)
    .eq("key", key);
  if (value) query = query.eq("value", value);
  const { error } = await query;
  if (error) {
    console.error("[apex/memory] forgetFact failed", error);
    return { ok: false };
  }
  return { ok: true };
}
